import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";

const RADIAN: number = Math.PI / 180;

/**
 * Place a frame and tell how each unknown moves it.
 *
 * The rule that gives a frame its velocity from its links gives each column as well, with
 * the column of the links in place of their velocity. The rates of everything that is no
 * unknown make the last column. A body without an unknown gives the velocity of its link there,
 * which one sweep tells without the column of any freedom. At another moment nobody asks for one.
 *
 * @param readMoves The link columns of this sweep when the caller also uses them to bound a step.
 */
export function moveFrameColumns(
  scene: IMeasuringScene,
  frame: IAutoMovieResolvedFrame,
  readMoves?: (body: number, link: number) => Float64Array | undefined,
): IAutoMovieStagingResult<IMovedFrame> {
  const placed: IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace> = placeFrame(
    scene.placing,
    frame,
  );
  if (!placed.success) return placed;
  const { at, sources, given } = placed.value;
  const count: number = scene.width + 1;
  const columns: Float64Array = new Float64Array(6 * count);
  let active: readonly number[] | undefined = sources.length === 0
    ? []
    : undefined;
  let chain: IMovedFrame["chain"];
  let drifts: boolean = given !== null;
  if (given !== null) {
    for (let row: number = 0; row < given.length; ++row)
      columns[count * row + scene.width] = given[row]!;
  }
  const r1: number = count;
  const r2: number = 2 * count;
  const r3: number = 3 * count;
  const r4: number = 4 * count;
  const r5: number = 5 * count;
  const { columnsByBody, poseByBody } = scene;
  for (let s: number = 0; s < sources.length; ++s) {
    const { body, link, matrix } = sources[s]!;
    let own: IMeasuringScene.IColumns | undefined =
      columnsByBody !== undefined ? columnsByBody[body] : undefined;
    if (columnsByBody === undefined) {
      for (let i: number = 0; i < scene.columns.length; ++i) {
        const candidate = scene.columns[i]!;
        if (candidate.body === body) {
          own = candidate;
          break;
        }
      }
    }
    let bodyPose: IAutoMovieResolvedPose.IBody | undefined =
      poseByBody !== undefined ? poseByBody[body] : undefined;
    if (poseByBody === undefined) {
      for (let i: number = 0; i < scene.pose.bodies.length; ++i) {
        const candidate = scene.pose.bodies[i]!;
        if (candidate.body === body) {
          bodyPose = candidate;
          break;
        }
      }
    }
    const { velocity, rates }: IAutoMovieResolvedPose.IBody = bodyPose!;
    if (velocity === null || rates === null) {
      drifts = false;
      if (own === undefined) continue;
    }
    const mass: boolean = link < 0;
    if (own === undefined && !mass) {
      const speeds: Float64Array | null = scene.placing.links[body]!.velocities;
      if (speeds === null) {
        drifts = false;
        continue;
      }
      for (let inner: number = 0; inner < 6; ++inner) {
        const moved: number = speeds[6 * link +
          inner]! *
          (inner < 3 ? 1 : RADIAN);
        if (moved === 0) continue;
        for (let row: number = 0; row < 6; ++row)
          columns[count * row +
            scene.width] =
            columns[count * row +
            scene.width]! + matrix[6 * row +
            inner]! * moved;
      }
      continue;
    }
    const moves: Float64Array = mass
      ? scene.placing.links[body]!.mass!.derivative
      : readMoves === undefined
        ? scene.moves.get(body)!.get(link)!
        : readMoves(body, link)!;
    const rows: number = mass ? 3 : 6;
    const stride: number = moves.length / rows;
    const isRigid: boolean = !mass && goesAlong(matrix);
    const lever: boolean = isRigid &&
      matrix[3] === 0 &&
      matrix[10] === 0 &&
      matrix[17] === 0;
    const add = (
      freedom: number,
      rate: number,
      column: number,
      out: Float64Array = columns,
    ): void => {
      if (isRigid) {
        const p: number = moves[3 * stride + freedom]! * rate * RADIAN;
        const q: number = moves[4 * stride + freedom]! * rate * RADIAN;
        const r: number = moves[5 * stride + freedom]! * rate * RADIAN;
        out[column] = out[column]! + moves[freedom]! * rate;
        out[r1 + column] = out[r1 + column]! + moves[stride + freedom]! * rate;
        out[r2 +
          column] =
          out[r2 +
          column]! + moves[2 * stride +
          freedom]! * rate;
        // A shift and a joint beside the chain turn nothing.
        if (p === 0 && q === 0 && r === 0) return;
        if (lever) {
          out[column] = out[column]! + matrix[4]! * q + matrix[5]! * r;
          out[r1 +
            column] =
            out[r1 +
            column]! + matrix[9]! * p + matrix[11]! * r;
          out[r2 +
            column] =
            out[r2 +
            column]! + matrix[15]! * p + matrix[16]! * q;
        } else {
          out[column] =
            out[column]! + matrix[3]! * p + matrix[4]! * q + matrix[5]! * r;
          out[r1 +
            column] =
            out[r1 +
            column]! + matrix[9]! * p + matrix[10]! * q + matrix[11]! * r;
          out[r2 +
            column] =
            out[r2 +
            column]! + matrix[15]! * p + matrix[16]! * q + matrix[17]! * r;
        }
        out[r3 + column] = out[r3 + column]! + p;
        out[r4 + column] = out[r4 + column]! + q;
        out[r5 + column] = out[r5 + column]! + r;
        return;
      }
      for (let inner: number = 0; inner < 3; ++inner) {
        const moved: number = moves[stride * inner + freedom]! * rate;
        out[column] = out[column]! + matrix[inner]! * moved;
        out[r1 + column] = out[r1 + column]! + matrix[6 + inner]! * moved;
        out[r2 + column] = out[r2 + column]! + matrix[12 + inner]! * moved;
        out[r3 + column] = out[r3 + column]! + matrix[18 + inner]! * moved;
        out[r4 + column] = out[r4 + column]! + matrix[24 + inner]! * moved;
        out[r5 + column] = out[r5 + column]! + matrix[30 + inner]! * moved;
      }
      for (let inner: number = 3; inner < rows; ++inner) {
        const moved: number = moves[stride * inner + freedom]! * rate * RADIAN;
        out[column] = out[column]! + matrix[inner]! * moved;
        out[r1 + column] = out[r1 + column]! + matrix[6 + inner]! * moved;
        out[r2 + column] = out[r2 + column]! + matrix[12 + inner]! * moved;
        out[r3 + column] = out[r3 + column]! + matrix[18 + inner]! * moved;
        out[r4 + column] = out[r4 + column]! + matrix[24 + inner]! * moved;
        out[r5 + column] = out[r5 + column]! + matrix[30 + inner]! * moved;
      }
    };
    const fixed: boolean = frame.type === "fixed" && isRigid && own !== undefined &&
      (bodyPose!.parted?.length ?? 0) === 0;
    if (own !== undefined) {
      const { freedoms, first, chains } = own;
      if (fixed) {
        let path = chains?.get(link);
        if (path === undefined) {
          // Follow the ancestry once. The solver can list its columns
          // in a different order from the rig, even within one joint.
          const links = scene.placing.bodies[body]!.rig.links;
          const carries = new Uint8Array(stride);
          carries.fill(1, 0, 6);
          for (let at = link; at > 0; at = links[at]!.parent) {
            const { first: start, count: size } = links[at]!;
            carries.fill(1, 6 + start, 6 + start + size);
          }
          const selected: number[] = [];
          for (let i = 0; i < freedoms.length; ++i) {
            const f = freedoms[i]!;
            if (carries[f]) {
              selected.push(first + i);
              carries[f] = 2;
            }
          }
          const prescribed: number[] = [];
          for (let f = 0; f < stride; ++f)
            if (carries[f] === 1) prescribed.push(f);
          path = { active: selected, prescribed };
          chains?.set(link, path);
        }
        active = path.active;
        for (const column of active) add(freedoms[column - first]!, 1, column);
        const moving: number[] = [];
        const speeds: number[] = [];
        chain = {
          sweep: scene.placing.links[body]!,
          moving,
          without: (shared) => {
            const out: Float64Array = columns.slice();
            for (let i: number = 0; i < 6; ++i)
              out[count * i + scene.width] = 0;
            let next = 0;
            for (let i = 0; i < moving.length; ++i) {
              if (shared[next] === moving[i]) ++next;
              else add(moving[i]!, speeds[i]!, scene.width, out);
            }
            return out;
          },
        };
        if (velocity !== null && rates !== null) {
          const { linear, angular } = velocity;
          const root = [
            linear.x,
            linear.y,
            linear.z,
            angular.x,
            angular.y,
            angular.z,
          ];
          for (const freedom of path.prescribed) {
            const rate = freedom < 6 ? root[freedom]! : rates[freedom - 6]!;
            if (rate === 0) continue;
            moving.push(freedom);
            speeds.push(rate);
            add(freedom, rate, scene.width);
          }
        }
        continue;
      }
      for (let index: number = 0; index < freedoms.length; ++index)
        add(freedoms[index]!, 1, first + index);
    }
    if (velocity === null || rates === null) continue;
    const mask: Uint8Array | undefined = own?.freeMask;
    const ownFreedoms: Int32Array | undefined = own?.freedoms;
    const isFree = (freedom: number): boolean => {
      if (ownFreedoms === undefined) return false;
      if (mask !== undefined) return mask[freedom] === 1;
      for (let i: number = 0; i < ownFreedoms.length; ++i)
        if (ownFreedoms[i] === freedom) return true;
      return false;
    };
    const driftCol: number = scene.width;
    const { linear, angular } = velocity;
    if (linear.x !== 0 && !isFree(0)) add(0, linear.x, driftCol);
    if (linear.y !== 0 && !isFree(1)) add(1, linear.y, driftCol);
    if (linear.z !== 0 && !isFree(2)) add(2, linear.z, driftCol);
    if (angular.x !== 0 && !isFree(3)) add(3, angular.x, driftCol);
    if (angular.y !== 0 && !isFree(4)) add(4, angular.y, driftCol);
    if (angular.z !== 0 && !isFree(5)) add(5, angular.z, driftCol);
    for (let k: number = 0; k < rates.length; ++k) {
      const rate: number = rates[k]!;
      if (rate !== 0 && !isFree(6 + k)) add(6 + k, rate, driftCol);
    }
  }
  return {
    ...placed,
    value: {
      at,
      columns,
      drifts,
      ...(active === undefined ? {} : { active }),
      ...(chain === undefined ? {} : { chain }),
    },
  };
}

/** Whether a frame goes along with its link as one rigid part, so that beside the lever its twist is that of the link. */
function goesAlong(matrix: Float64Array): boolean {
  for (let row: number = 0; row < 6; ++row)
    for (let inner: number = 0; inner < (row < 3 ? 3 : 6); ++inner)
      if (matrix[6 * row + inner] !== (row === inner ? 1 : 0)) return false;
  return true;
}
