import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySkinOffsetOperations,
  AutoMovieGeometrySkinning,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigCoordinate,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPlacedRig } from "../skin-rig/IHumanPlacedRig";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { prepareHumanTargetShape } from "../skin-rig/prepareHumanTargetShape";
import { reflectHumanShape } from "../skin-rig/reflectHumanShape";
import { listHungVertices } from "./listHungVertices";
import { isMirroredBodyTurn } from "./isMirroredBodyTurn";
import { isSagittalMirrorVec } from "./isSagittalMirrorVec";
import { mirrorBoneName } from "./mirrorBoneName";
import { prepareBodyTargetPoser } from "./prepareBodyTargetPoser";
import { rampSkinSamples } from "./rampSkinSamples";
import { restTurnAxis } from "./restTurnAxis";
import { spreadSkinShift } from "./spreadSkinShift";

/**
 * Shape the skin over the joints that open from the bend in which they are bound.
 *
 * The blend of two bones spreads a turn over a length of skin, because a deep bend needs that much. Where a bent joint opens,
 * the skin beside the crease then stands off its bones in front and too near to them behind, which shows as a level band. So
 * each point keeps the distance from both bones together that it has at rest, outwards as well as inwards. The side that
 * bends farther gets no shape: there the flesh comes nearer, and the contact decides.
 *
 * It holds for every joint that turns about its flexion and not aside, such as elbows, fingers and knees. One that is bound
 * straight has nothing to open.
 *
 * @param mesh The skinned rest mesh with its normals.
 * @param lines The straight pieces of bone that the joints carry.
 * @param accuracy The greatest error of a point that is allowed, metres.
 * @param reader The target reader of this rest surface.
 */
export function prepareOpeningTargets(
  mesh: IAutoMovieMesh,
  rig: IAutoMovieSkinRig,
  lines: readonly AutoMovieGeometrySkinning.ISkinBone[],
  accuracy: number,
  reader?: ReturnType<typeof prepareHumanTargetShape>,
  prepared?: ReturnType<typeof prepareBodyTargetPoser>,
  partners?: Int32Array,
): IAutoMovieMeshMorphTarget[] {
  const { skin, positions, normals, indices } = mesh;
  if (!skin || !normals || !indices) return [];
  const pieces: ReadonlyMap<string, readonly IPiece[]> = new Map(
    lines.map(({ joint, pieces: own }) => [joint, own]),
  );
  const joints = rig.rig.joints ?? [];
  const parentOf: ReadonlyMap<string, string> = new Map(
    joints.map(({ parent, child }) => [child, parent]),
  );
  const hinges = joints.flatMap(({ id, parent, child, motion }) => {
    const flexion = motion.type === "axes"
      ? motion.axes.find(
          (axis) => axis.id === "flexion" && axis.motion === "turn",
        )
      : undefined;
    if (
      motion.type !== "axes" || !flexion?.range || motion.axes.some((axis) => axis.id === "abduction")
    )
      return [];
    const [above, below] = [pieces.get(parent), pieces.get(child)];
    return above?.length && below?.length
      ? [{ id, child, range: flexion.range, axes: motion.axes, axis: flexion, above, below }]
      : [];
  });
  if (hinges.length === 0) return [];
  const { poser, rest, place, mirrored: pairedLimits, blend: skinInto } = prepared ??
    prepareBodyTargetPoser(mesh, rig);
  const shape: ReturnType<typeof prepareHumanTargetShape> = reader ??
    prepareHumanTargetShape({ positions, normals, indices });
  const least: number = leastHumanShift(accuracy);
  const posed: Float64Array = new Float64Array(positions.length);

  const hung: ReturnType<typeof listHungVertices> = listHungVertices(
    skin,
    parentOf,
    hinges.map(({ child }) => child),
    "shared",
  );
  /** The reader wants the shift of every vertex. It is laid for one shape at a time and taken out again. */
  const whole: Float64Array = new Float64Array(positions.length);
  const fullPartners: Int32Array | undefined =
    partners !== undefined && partners.length === positions.length / 3
      ? partners
      : undefined;
  const solved: Map<string, {
    readonly worldAxis: IAutoMovieVector3 | undefined;
    readonly start: number;
    readonly range: { readonly least: number; readonly most: number };
    readonly childPos: IAutoMovieVector3;
    readonly from: IAutoMovieVector3;
    readonly direction: IAutoMovieVector3;
    readonly opensLeast: boolean;
    readonly opensMost: boolean;
    readonly above: readonly IPiece[];
    readonly below: readonly IPiece[];
    readonly vertices: Int32Array;
    readonly targets: readonly IAutoMovieMeshMorphTarget[];
  }> = new Map();
  const mirroredPieces = (a: readonly IPiece[], b: readonly IPiece[]): boolean =>
    a.length === b.length && a.every((p, i) =>
      isSagittalMirrorVec(p.from, b[i]!.from) && isSagittalMirrorVec(p.to, b[i]!.to),
    );

  return hinges.flatMap((
    { id, child, range, axes, axis, above, below },
    hinge,
  ): IAutoMovieMeshMorphTarget[] => {
    if (hung[hinge]!.shared.length === 0) return [];
    const coordinate: IAutoMovieRigCoordinate = { of: id, axis: "flexion" };
    const valueOf = poser.valueOf(coordinate)!;
    const start: number = valueOf(poser.rest);
    // Only the piece below turns relative to the one above.
    const last: IPiece = nearestTo(above, below[0]!.from);
    const from: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(last.to, last.from));
    const direction: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(below[0]!.to, below[0]!.from);
    const bendAt = (bones: readonly IAutoMovieResolvedBone[]): number =>
      angleBetween(from, AutoMovieGeometryVector3.normalize(turnBy(moveOf(child, rest, bones).turn, direction)));
    const bent: number = bendAt(rest);
    // Test locally at rest whether turning toward a limit reduces the bend before posing the full rig.
    const childRest: IAutoMovieResolvedBone = rest.find((one) => one.bone === child)!;
    const turn = restTurnAxis(poser, id, axes, axis, childRest.worldRotation);
    const worldAxis: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(turn.direction);
    const mirrorAxis = turn.atChild ? worldAxis : undefined;
    const opensToward = (value: number): boolean => {
      const delta: number = value - start;
      if (Math.abs(delta) <= STRAIGHT) return false;
      const probe: number = Math.sign(delta) * Math.min(1, Math.abs(delta));
      const turned: IAutoMovieVector3 = turnBy(AutoMovieGeometryQuaternion.prepareAxisAngle(worldAxis)(probe), direction);
      return angleBetween(from, AutoMovieGeometryVector3.normalize(turned)) < bent;
    };
    const opensLeast: boolean = opensToward(range.least);
    const opensMost: boolean = opensToward(range.most);

    if (fullPartners !== undefined) {
      const mirror: string | undefined = mirrorBoneName(id);
      const prior = mirror === undefined ? undefined : solved.get(mirror);
      if (
        prior !== undefined &&
        Math.abs(start - prior.start) <= 1e-6 &&
        Math.abs(range.least - prior.range.least) <= 1e-6 &&
        Math.abs(range.most - prior.range.most) <= 1e-6 &&
        opensLeast === prior.opensLeast &&
        opensMost === prior.opensMost &&
        isSagittalMirrorVec(childRest.worldPosition, prior.childPos) &&
        isSagittalMirrorVec(from, prior.from) &&
        isSagittalMirrorVec(direction, prior.direction) &&
        mirroredPieces(above, prior.above) &&
        mirroredPieces(below, prior.below) &&
        pairedLimits(mirror!, id) &&
        isMirroredBodyTurn(prior, mirrorAxis, 1, hung[hinge]!.shared, skin, positions, normals, fullPartners)
      ) {
        if (prior.targets.length === 0) return [];
        const reflected: (IAutoMovieMeshMorphTarget | undefined)[] = prior.targets.map(
          (target, i): IAutoMovieMeshMorphTarget | undefined => {
            const shapeMirrored = reflectHumanShape(target, fullPartners);
            if (shapeMirrored === undefined) return undefined;
            return {
              name: `${id}_opening${i + 1}`,
              ...shapeMirrored,
              weight: {
                factors: [{
                  coordinate,
                  curve: target.weight!.factors[0]!.curve,
                }],
              },
            };
          },
        );
        if (reflected.every((t): t is IAutoMovieMeshMorphTarget => t !== undefined))
          return reflected;
      }
    }

    const vertices: Int32Array = Int32Array.from(hung[hinge]!.shared);
    let endpoint: IHumanPlacedRig | undefined;
    let end: number = start;
    for (const [value, opens] of [[range.least, opensLeast], [range.most, opensMost]] as const) {
      if (!opens) continue;
      const trial: IHumanPlacedRig = place([{ coordinate, value }]);
      if (bendAt(trial.bones) < bent - STRAIGHT) {
        endpoint = trial;
        end = value;
        break;
      }
    }
    if (!endpoint) {
      if (fullPartners !== undefined) solved.set(id, { worldAxis: mirrorAxis, start, range, childPos: childRest.worldPosition, from, direction, opensLeast, opensMost, above, below, vertices, targets: [] });
      return [];
    }
    // Skin that the joint moves by a part.
    const aboveFlat: Float64Array = packPieces(above);
    const straightFlat: Float64Array = packPieces([...above, ...below]);
    const bothFlat: Float64Array = new Float64Array(
      (above.length + below.length) * 7,
    );
    bothFlat.set(aboveFlat, 0);
    const belowCount: number = below.length;
    const aboveCount: number = above.length;
    const kept: Float64Array = new Float64Array(vertices.length);
    for (let k: number = 0; k < vertices.length; ++k) {
      const o: number = 3 * vertices[k]!;
      kept[k] = nearestDistFlat(
        straightFlat,
        aboveCount + belowCount,
        positions[o]!,
        positions[o + 1]!,
        positions[o + 2]!,
      );
    }
    const matrices: Float64Array = new Float64Array(9 * vertices.length);
    const sampleAt = (i: number): { value: number; shift: Float64Array; most: number } => {
      const value: number = start + (end - start) * (i + 1) / STEPS;
      const { posed: taken, bones } = Object.is(value, end) ? endpoint : place([{ coordinate, value }]);
      const move: IMove = moveOf(child, rest, bones);
      for (let b: number = 0; b < belowCount; ++b) {
        const piece: IPiece = below[b]!;
        const f: IAutoMovieVector3 = moveBy(move, piece.from);
        const t: IAutoMovieVector3 = moveBy(move, piece.to);
        const ax: number = t.x - f.x;
        const ay: number = t.y - f.y;
        const az: number = t.z - f.z;
        const sq: number = ax * ax + ay * ay + az * az;
        const off: number = (aboveCount + b) * 7;
        bothFlat[off] = f.x;
        bothFlat[off + 1] = f.y;
        bothFlat[off + 2] = f.z;
        bothFlat[off + 3] = ax;
        bothFlat[off + 4] = ay;
        bothFlat[off + 5] = az;
        bothFlat[off + 6] = sq === 0 ? 0 : 1 / sq;
      }
      const totalPieces: number = aboveCount + belowCount;
      skinInto(bones, posed, undefined, vertices, undefined, matrices);
      const shift: Float64Array = new Float64Array(3 * vertices.length);
      let most: number = 0;
      for (let k: number = 0; k < vertices.length; ++k) {
        const o: number = 3 * vertices[k]!;
        const px: number = posed[o]!;
        const py: number = posed[o + 1]!;
        const pz: number = posed[o + 2]!;
        let bestD2: number = Infinity;
        let nx: number = px;
        let ny: number = py;
        let nz: number = pz;
        for (let p: number = 0; p < totalPieces; ++p) {
          const po: number = p * 7;
          const fx: number = bothFlat[po]!;
          const fy: number = bothFlat[po + 1]!;
          const fz: number = bothFlat[po + 2]!;
          const ax: number = bothFlat[po + 3]!;
          const ay: number = bothFlat[po + 4]!;
          const az: number = bothFlat[po + 5]!;
          const invSq: number = bothFlat[po + 6]!;
          let share: number =
            invSq === 0
              ? 0
              : ((px - fx) * ax + (py - fy) * ay + (pz - fz) * az) * invSq;
          if (share < 0) share = 0;
          else if (share > 1) share = 1;
          const atx: number = fx + ax * share;
          const aty: number = fy + ay * share;
          const atz: number = fz + az * share;
          const dx: number = px - atx;
          const dy: number = py - aty;
          const dz: number = pz - atz;
          const d2: number = dx * dx + dy * dy + dz * dz;
          if (d2 < bestD2) {
            bestD2 = d2;
            nx = atx;
            ny = aty;
            nz = atz;
          }
        }
        if (bestD2 === 0 || bestD2 === Infinity) continue;
        const way: number = Math.sqrt(bestD2);
        const factor: number = kept[k]! / way - 1;
        const bx: number = (px - nx) * factor;
        const by: number = (py - ny) * factor;
        const bz: number = (pz - nz) * factor;
        const mag: number = Math.abs(kept[k]! - way);
        if (mag > most) most = mag;
        AutoMovieGeometrySkinOffsetOperations.restoreSkinOffset(matrices, 9 * k, bx, by, bz, shift, 3 * k);
      }
      return { value: valueOf(taken), shift, most };
    };
    // Nearest bone pieces can change during the turn. A small endpoint
    // residual alone cannot rule out a visible correction in between.
    const samples = Array.from({ length: STEPS }, (_, i) => sampleAt(i));
    if (samples.every(({ most }): boolean => most < SEEN)) {
      if (fullPartners !== undefined) solved.set(id, { worldAxis: mirrorAxis, start, range, childPos: childRest.worldPosition, from, direction, opensLeast, opensMost, above, below, vertices, targets: [] });
      return [];
    }
    const curves: ReturnType<typeof rampSkinSamples> = rampSkinSamples(start, samples.map((
      { value },
    ) => value));
    const least2: number = least * least;
    const targets: IAutoMovieMeshMorphTarget[] = samples.map(({ shift }, i) => {
      spreadSkinShift(shift, vertices, whole);
      const moved: number[] = [];
      for (let k: number = 0; k < vertices.length; ++k) {
        const v: number = vertices[k]!;
        const o: number = 3 * v;
        const wx: number = whole[o]!;
        const wy: number = whole[o + 1]!;
        const wz: number = whole[o + 2]!;
        if (wx * wx + wy * wy + wz * wz >= least2) moved.push(v);
      }
      return {
        name: `${id}_opening${i + 1}`,
        ...shape(whole, moved),
        weight: { factors: [{ coordinate, curve: { points: curves[i]! } }] },
      };
    });
    for (let k: number = 0; k < vertices.length; ++k) {
      const o: number = 3 * vertices[k]!;
      whole[o] = 0;
      whole[o + 1] = 0;
      whole[o + 2] = 0;
    }
    if (fullPartners !== undefined) solved.set(id, { worldAxis: mirrorAxis, start, range, childPos: childRest.worldPosition, from, direction, opensLeast, opensMost, above, below, vertices, targets });
    return targets;
  });
}
/** Shapes from rest to the straight limb. Own: with three, the skin between two is straight enough. */
const STEPS: number = 3;
/** Way that the blend has to miss before a joint gets shapes, metres. Own: a millimetre beside a crease shows as a band. */
const SEEN: number = 0.001;

/** A joint that opens by less than this from its rest is bound straight, degrees. */
const STRAIGHT: number = 1;

type IPiece = AutoMovieGeometrySkinning.ISkinBone["pieces"][number];

/** How a bone moves from its rest: a turn about its joint, which goes to another place. */
interface IMove {
  readonly turn: IAutoMovieQuaternion;
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
}

const turnBy = (
  turn: IAutoMovieQuaternion,
  way: IAutoMovieVector3,
): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(turn, way);
const moveBy = (
  { turn, from, to }: IMove,
  point: IAutoMovieVector3,
): IAutoMovieVector3 => AutoMovieGeometryVector3.add(to, turnBy(turn, AutoMovieGeometryVector3.subtract(point, from)));

function moveOf(
  bone: string,
  rest: readonly IAutoMovieResolvedBone[],
  bones: readonly IAutoMovieResolvedBone[],
): IMove {
  const [before, after]: IAutoMovieResolvedBone[] = [rest, bones].map(
    (all) => all.find((one) => one.bone === bone)!,
  );
  return {
    turn: AutoMovieGeometryQuaternion.multiply(after!.worldRotation, AutoMovieGeometryQuaternion.inverse(before!.worldRotation)),
    from: before!.worldPosition,
    to: after!.worldPosition,
  };
}

function angleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return 2 * AutoMovieGeometryMath.atan2(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(a, b)), AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.add(a, b))) * 180 /
    Math.PI;
}

/** The piece that ends nearest to a joint. */
function nearestTo(
  pieces: readonly IPiece[],
  joint: IAutoMovieVector3,
): IPiece {
  return pieces.reduce(
    (best, one) => (AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(one.to, joint)) < AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(best.to, joint))
      ? one
      : best),
  );
}

/** Pack segment endpoints and inverse squared lengths into a flat Float64Array (`7` scalars per piece). */
function packPieces(pieces: readonly IPiece[]): Float64Array {
  const flat: Float64Array = new Float64Array(pieces.length * 7);
  for (let i: number = 0; i < pieces.length; ++i) {
    const { from, to } = pieces[i]!;
    const ax: number = to.x - from.x;
    const ay: number = to.y - from.y;
    const az: number = to.z - from.z;
    const sq: number = ax * ax + ay * ay + az * az;
    const o: number = i * 7;
    flat[o] = from.x;
    flat[o + 1] = from.y;
    flat[o + 2] = from.z;
    flat[o + 3] = ax;
    flat[o + 4] = ay;
    flat[o + 5] = az;
    flat[o + 6] = sq === 0 ? 0 : 1 / sq;
  }
  return flat;
}

/** Distance from `(px, py, pz)` to the nearest point on packed pieces. */
function nearestDistFlat(
  flat: Float64Array,
  count: number,
  px: number,
  py: number,
  pz: number,
): number {
  let bestD2: number = Infinity;
  for (let i: number = 0; i < count; ++i) {
    const o: number = i * 7;
    const fx: number = flat[o]!;
    const fy: number = flat[o + 1]!;
    const fz: number = flat[o + 2]!;
    const ax: number = flat[o + 3]!;
    const ay: number = flat[o + 4]!;
    const az: number = flat[o + 5]!;
    const invSq: number = flat[o + 6]!;
    let share: number =
      invSq === 0
        ? 0
        : ((px - fx) * ax + (py - fy) * ay + (pz - fz) * az) * invSq;
    if (share < 0) share = 0;
    else if (share > 1) share = 1;
    const dx: number = px - (fx + ax * share);
    const dy: number = py - (fy + ay * share);
    const dz: number = pz - (fz + az * share);
    const d2: number = dx * dx + dy * dy + dz * dz;
    if (d2 < bestD2) bestD2 = d2;
  }
  return Math.sqrt(bestD2);
}
