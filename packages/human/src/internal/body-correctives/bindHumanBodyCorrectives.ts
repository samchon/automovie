import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TWIST_SEGMENTS } from "../body-rig/HUMAN_TWIST_SEGMENTS";
import type { IHumanTwistSegment } from "../body-rig/IHumanTwistSegment";
import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import { shareHumanTemplateTriangle } from "../body-weights/shareHumanTemplateTriangle";
import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { HUMAN_BODY_CORRECTIVES_SOMA } from "./HUMAN_BODY_CORRECTIVES_SOMA";
import type { IHumanBodyCorrectiveTemplate } from "./IHumanBodyCorrectiveTemplate";
import { fitHumanTemplateJoints } from "./fitHumanTemplateJoints";
import { readHumanBodyCorrectiveTemplate } from "./readHumanBodyCorrectiveTemplate";

const Q = AutoMovieGeometryQuaternion;

/**
 * Bind SOMA-X's corrective network to a Human's skin.
 *
 * The network reads the template's joints, each of which rides one of our
 * bones from its place in the registered rest pose. Each skin vertex takes the
 * displacement of its closest point on the registered template, as
 * `soma/geometry/barycentric_interp.py` `BarycentricInterpolator` (NVIDIA
 * SOMA-X 01ab5b5, Apache-2.0) carries a surface onto another. The template's
 * twist joints count as their segments, as in `soma/body/soma.py`
 * `_repose_public_bind_pose`.
 *
 * At the template surface the network gives the full displacement v.
 * Away from it the nearest point can jump across a fold. For a separation
 * d, minimize h² |u - v|² + d² |u|², where h is the registered template's
 * RMS edge length. This leaves the residual on the uncorrected skinned
 * point. A common sampling scale keeps the gain continuous across triangle
 * boundaries and invariant under a change of units.
 *
 * @param positions The skin's rest vertices, xyz triples in metres.
 * @param restBones The rest skeleton's resolved bones.
 * @param registration `HUMAN_BODY_WEIGHTS_SOMA` registered on that skeleton.
 * @param confidence Additional transfer confidence at a packed skin vertex.
 */
export function bindHumanBodyCorrectives(
  positions: ArrayLike<number>,
  restBones: readonly IAutoMovieResolvedBone[],
  registration: IHumanBodyTemplateRegistration,
  confidence?: (vertex: number, corners: Int32Array, shares: Float64Array) => number,
): IAutoMovieMeshSkinCorrectives {
  const rest: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
    restBones.map(
      (
        bone: IAutoMovieResolvedBone,
      ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [bone.bone, bone],
    ),
  );
  function restOf(bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone {
    const found: IAutoMovieResolvedBone | undefined = rest.get(bone);
    if (found === undefined)
      throw new Error(`The correctives read "${bone}", which the rest lacks.`);
    return found;
  }

  const { joints, folds, rows, network }: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate(registration.template);
  const fitted: IAutoMovieQuaternion[] = fitHumanTemplateJoints(
    joints,
    rows,
    registration,
  );
  const bound: IAutoMovieQuaternion[] = joints.map(
    ({ rotation: [x, y, z, w] }: IHumanBodyWeightSource.IJoint) => ({
      x,
      y,
      z,
      w,
    }),
  );

  const { output }: IAutoMovieMeshSkinCorrectives.INetwork = network;
  const inputs: IAutoMovieMeshSkinCorrectives.IJoint[] =
    HUMAN_BODY_CORRECTIVES_SOMA.inputs.map(
      (input: number): IAutoMovieMeshSkinCorrectives.IJoint => {
        const j: number = folds[input]!;
        const p: number = joints[j]!.parent;
        if (p < 0) throw new Error("The correctives read the template's root.");
        const bone = joints[j]!.carrier as AutoMovieHumanoidBone;
        const parent = joints[p]!.carrier as AutoMovieHumanoidBone;
        // The joint's rotation from its parent, less the bind pose's.
        return {
          bone,
          parent,
          before: Q.multiply(
            Q.multiply(Q.inverse(bound[j]!), bound[p]!),
            Q.multiply(Q.inverse(fitted[p]!), restOf(parent).worldRotation),
          ),
          after: Q.multiply(Q.inverse(restOf(bone).worldRotation), fitted[j]!),
        };
      },
    );

  const reached: Uint8Array = new Uint8Array(rows.starts.length - 1);
  for (let k: number = 0; k < output.columns.length; k += 3)
    reached[output.columns[k]! / 3] = 1;
  const templateIndices = registration.template.indices;
  const templateTriCount: number = (templateIndices.length / 3) | 0;
  const triReached: Uint8Array = new Uint8Array(templateTriCount);
  for (let t: number = 0; t < templateTriCount; ++t) {
    const o: number = 3 * t;
    if (
      reached[templateIndices[o]!] === 1 ||
      reached[templateIndices[o + 1]!] === 1 ||
      reached[templateIndices[o + 2]!] === 1
    )
      triReached[t] = 1;
  }
  const nearest: IHumanTongueLiningQuery.INearest = {
    triangle: 0,
    point: new Float64Array(3),
  };
  const corner: Int32Array = new Int32Array(3);
  const share: Float64Array = new Float64Array(3);
  const vertexCount: number = Math.ceil(positions.length / 3);
  const movedBuf: Uint32Array = new Uint32Array(vertexCount);
  const cornersBuf: Uint16Array = new Uint16Array(3 * vertexCount);
  const sharesBuf: Float32Array = new Float32Array(3 * vertexCount);
  let movedCount: number = 0;
  const spacing2: number = meanSquaredEdge(registration);
  const precomputed = registration.nearest;
  const preTriangles = precomputed?.triangles;
  const prePoints = precomputed?.points;
  const preDistances = precomputed?.distances;
  const preLen: number = preTriangles?.length ?? 0;
  const surface = registration.surface;
  const queryReached = surface.prepareReachedQuery?.(triReached);
  const templatePositions = registration.positions;
  for (let v: number = 0; 3 * v < positions.length; ++v) {
    const cachedTri: number = v < preLen ? preTriangles![v]! : -1;
    let distance: number;
    if (cachedTri >= 0) {
      if (triReached[cachedTri] === 0) continue;
      distance = preDistances![v]!;
      nearest.triangle = cachedTri;
      const o: number = 3 * v;
      nearest.point[0] = prePoints![o]!;
      nearest.point[1] = prePoints![o + 1]!;
      nearest.point[2] = prePoints![o + 2]!;
    } else if (queryReached !== undefined) {
      const o: number = 3 * v;
      distance = queryReached(
        positions[o]!,
        positions[o + 1]!,
        positions[o + 2]!,
        nearest,
      );
      if (distance === Infinity) continue;
    } else {
      const o: number = 3 * v;
      distance = surface.queryWithin(
        positions[o]!,
        positions[o + 1]!,
        positions[o + 2]!,
        Infinity,
        undefined,
        nearest,
      );
      if (triReached[nearest.triangle] === 0) continue;
    }
    const tOff: number = 3 * nearest.triangle;
    const c0: number = templateIndices[tOff]!;
    const c1: number = templateIndices[tOff + 1]!;
    const c2: number = templateIndices[tOff + 2]!;
    corner[0] = c0;
    corner[1] = c1;
    corner[2] = c2;
    shareHumanTemplateTriangle(
      templatePositions,
      corner,
      nearest.point,
      share,
    );
    // Round the total once so the three archive shares cannot overshoot it.
    const total: number = Math.round(
      65_535 * spacing2 / (spacing2 + distance * distance) * (confidence?.(v, corner, share) ?? 1),
    );
    if (total === 0) continue;
    const outIdx: number = movedCount++;
    const out3: number = 3 * outIdx;
    movedBuf[outIdx] = v;
    cornersBuf[out3] = c0;
    cornersBuf[out3 + 1] = c1;
    cornersBuf[out3 + 2] = c2;
    const second: number = Math.round(total * share[1]!);
    const third: number = Math.min(
      Math.round(total * share[2]!),
      total - second,
    );
    sharesBuf[out3] = (total - second - third) / 65_535;
    sharesBuf[out3 + 1] = second / 65_535;
    sharesBuf[out3 + 2] = third / 65_535;
  }

  return {
    network,
    joints: inputs,
    swings: HUMAN_TWIST_SEGMENTS.filter(
      (segment: IHumanTwistSegment): boolean => segment.carriesEnd,
    ).flatMap(
      (segment: IHumanTwistSegment): IAutoMovieMeshSkinCorrectives.ISwing[] =>
        (["left", "right"] as const).map(
          (side: "left" | "right"): IAutoMovieMeshSkinCorrectives.ISwing => {
            const bone = `${side}${segment.start}` as AutoMovieHumanoidBone;
            const start: IAutoMovieResolvedBone = restOf(bone);
            const end: IAutoMovieVector3 = restOf(
              `${side}${segment.tip}` as AutoMovieHumanoidBone,
            ).worldPosition;
            const { x, y, z }: IAutoMovieVector3 = Q.rotateVector(
              Q.inverse(start.worldRotation),
              {
                x: end.x - start.worldPosition.x,
                y: end.y - start.worldPosition.y,
                z: end.z - start.worldPosition.z,
              },
            );
            const length: number = Math.hypot(x, y, z);
            return {
              bone,
              parent: `${side}${segment.parent}` as AutoMovieHumanoidBone,
              axis: { x: x / length, y: y / length, z: z / length },
            };
          },
        ),
    ),
    turns: fitted.flatMap((turn: IAutoMovieQuaternion, j: number): number[] => {
      const { x, y, z, w }: IAutoMovieQuaternion = Q.normalize(
        Q.multiply(turn, Q.inverse(bound[j]!)),
      );
      return [x, y, z, w];
    }),
    moved: movedBuf.slice(0, movedCount),
    corners: cornersBuf.slice(0, 3 * movedCount),
    shares: sharesBuf.slice(0, 3 * movedCount),
  };
}

/** Count each directed edge once per incident template triangle. */
function meanSquaredEdge(registration: IHumanBodyTemplateRegistration): number {
  const { positions, template: { indices } } = registration;
  let sum: number = 0;
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    const d0x: number = ax - bx;
    const d0y: number = ay - by;
    const d0z: number = az - bz;
    sum += d0x * d0x;
    sum += d0y * d0y;
    sum += d0z * d0z;
    const d1x: number = bx - cx;
    const d1y: number = by - cy;
    const d1z: number = bz - cz;
    sum += d1x * d1x;
    sum += d1y * d1y;
    sum += d1z * d1z;
    const d2x: number = cx - ax;
    const d2y: number = cy - ay;
    const d2z: number = cz - az;
    sum += d2x * d2x;
    sum += d2y * d2y;
    sum += d2z * d2z;
  }
  return sum / indices.length;
}
