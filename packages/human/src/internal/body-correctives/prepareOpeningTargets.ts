import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySkinning,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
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
import { hasMirroredCouplings } from "./hasMirroredCouplings";
import { isFullMirror } from "./isFullMirror";
import { isMirroredBodyTurn } from "./isMirroredBodyTurn";
import { isSagittalMirrorVec } from "./isSagittalMirrorVec";
import { mirrorBoneName } from "./mirrorBoneName";
import { prepareBodyTargetPoser } from "./prepareBodyTargetPoser";
import { rampSkinSamples } from "./rampSkinSamples";
import { restTurnAxis } from "./restTurnAxis";
import { restoreSkinShift } from "./restoreSkinShift";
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
  const { poser, rest, place, blend: skinInto } = prepared ??
    prepareBodyTargetPoser(mesh, rig);
  const shape: ReturnType<typeof prepareHumanTargetShape> = reader ??
    prepareHumanTargetShape({ positions, normals, indices });
  const least: number = leastHumanShift(accuracy);
  const posed: Float64Array = new Float64Array(positions.length);

  const hung: ReturnType<typeof listHungVertices> = listHungVertices(
    skin,
    parentOf,
    hinges.map(({ child }) => child),
  );
  /** The reader wants the shift of every vertex. It is laid for one shape at a time and taken out again. */
  const whole: Float64Array = new Float64Array(positions.length);
  const fullPartners: Int32Array | undefined = isFullMirror(partners) ? partners : undefined;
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
    const from: IAutoMovieVector3 = V.normalize(V.subtract(last.to, last.from));
    const direction: IAutoMovieVector3 = V.subtract(below[0]!.to, below[0]!.from);
    const bendAt = (bones: readonly IAutoMovieResolvedBone[]): number =>
      angleBetween(from, V.normalize(turnBy(moveOf(child, rest, bones).turn, direction)));
    const bent: number = bendAt(rest);
    // Test locally at rest whether turning toward a limit reduces the bend before posing the full rig.
    const childRest: IAutoMovieResolvedBone = rest.find((one) => one.bone === child)!;
    const turn = restTurnAxis(poser, id, axes, axis, childRest.worldRotation);
    const worldAxis: IAutoMovieVector3 = V.normalize(turn.direction);
    const mirrorAxis = turn.atChild ? worldAxis : undefined;
    const opensToward = (value: number): boolean => {
      const delta: number = value - start;
      if (Math.abs(delta) <= STRAIGHT) return false;
      const probe: number = Math.sign(delta) * Math.min(1, Math.abs(delta));
      const turned: IAutoMovieVector3 = turnBy(Q.prepareAxisAngle(worldAxis)(probe), direction);
      return angleBetween(from, V.normalize(turned)) < bent;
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
        hasMirroredCouplings(rig, mirror!, id) &&
        isMirroredBodyTurn(prior, mirrorAxis, 1, hung[hinge]!.shared, skin, normals, fullPartners)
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
    const straight: readonly IPiece[] = [...above, ...below];
    const kept: Float64Array = Float64Array.from(vertices, (v) => nearestOn(straight, pointOf(positions, v)).way);
    const matrices: Float64Array = new Float64Array(9 * vertices.length);
    const samples = Array.from({ length: STEPS }, (_, i) => {
      const value: number = start + (end - start) * (i + 1) / STEPS;
      const { posed: taken, bones } = Object.is(value, end) ? endpoint : place([{ coordinate, value }]);
      const move: IMove = moveOf(child, rest, bones);
      const both: readonly IPiece[] = [...above, ...below.map(({ from, to }) => ({ from: moveBy(move, from), to: moveBy(move, to) }))];
      skinInto(bones, posed, undefined, vertices, undefined, matrices);
      const shift: Float64Array = new Float64Array(3 * vertices.length);
      let most: number = 0;
      vertices.forEach((v, k) => {
        const point: IAutoMovieVector3 = pointOf(posed, v);
        const { near, way } = nearestOn(both, point);
        if (way === 0) return;
        const back: IAutoMovieVector3 = V.scale(V.subtract(point, near), kept[k]! / way - 1);
        most = Math.max(most, V.length(back));
        restoreSkinShift(matrices, 9 * k, back.x, back.y, back.z, shift, 3 * k);
      });
      return { value: valueOf(taken), shift, most };
    });
    if (samples.every(({ most }) => most < SEEN)) {
      if (fullPartners !== undefined) solved.set(id, { worldAxis: mirrorAxis, start, range, childPos: childRest.worldPosition, from, direction, opensLeast, opensMost, above, below, vertices, targets: [] });
      return [];
    }
    const curves: ReturnType<typeof rampSkinSamples> = rampSkinSamples(start, samples.map((
      { value },
    ) => value));
    const targets: IAutoMovieMeshMorphTarget[] = samples.map(({ shift }, i) => ({
      name: `${id}_opening${i + 1}`,
      ...shape(spreadSkinShift(shift, vertices, whole), Array.from(vertices).filter((
        v,
      ) => V.length(pointOf(whole, v)) >= least)),
      weight: { factors: [{ coordinate, curve: { points: curves[i]! } }] },
    }));
    for (const v of vertices) whole.fill(0, 3 * v, 3 * v + 3);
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
): IAutoMovieVector3 => Q.rotateVector(turn, way);
const moveBy = (
  { turn, from, to }: IMove,
  point: IAutoMovieVector3,
): IAutoMovieVector3 => V.add(to, turnBy(turn, V.subtract(point, from)));
const pointOf = (list: ArrayLike<number>, v: number): IAutoMovieVector3 => ({
  x: list[3 * v]!,
  y: list[3 * v + 1]!,
  z: list[3 * v + 2]!,
});

function moveOf(
  bone: string,
  rest: readonly IAutoMovieResolvedBone[],
  bones: readonly IAutoMovieResolvedBone[],
): IMove {
  const [before, after]: IAutoMovieResolvedBone[] = [rest, bones].map(
    (all) => all.find((one) => one.bone === bone)!,
  );
  return {
    turn: Q.multiply(after!.worldRotation, Q.inverse(before!.worldRotation)),
    from: before!.worldPosition,
    to: after!.worldPosition,
  };
}

function angleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return 2 * AutoMovieGeometryMath.atan2(V.length(V.subtract(a, b)), V.length(V.add(a, b))) * 180 /
    Math.PI;
}

/** The piece that ends nearest to a joint. */
function nearestTo(
  pieces: readonly IPiece[],
  joint: IAutoMovieVector3,
): IPiece {
  return pieces.reduce(
    (best, one) => (V.length(V.subtract(one.to, joint)) < V.length(V.subtract(best.to, joint))
      ? one
      : best),
  );
}

/** The nearest place on some pieces and the way to it. */
function nearestOn(
  pieces: readonly IPiece[],
  point: IAutoMovieVector3,
): { readonly near: IAutoMovieVector3; readonly way: number } {
  let [near, way]: [IAutoMovieVector3, number] = [point, Infinity];
  for (const { from, to } of pieces) {
    const along: IAutoMovieVector3 = V.subtract(to, from);
    const square: number = V.dot(along, along);
    const share: number = square === 0
      ? 0
      : Math.min(1, Math.max(0, V.dot(V.subtract(point, from), along) / square));
    const at: IAutoMovieVector3 = V.addScaled(from, along, share);
    const away: number = V.length(V.subtract(point, at));
    if (away < way) [near, way] = [at, away];
  }
  return { near, way };
}
