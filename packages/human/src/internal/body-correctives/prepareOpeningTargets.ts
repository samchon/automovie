import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySkinning,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh, IAutoMovieMeshMorphTarget, IAutoMovieQuaternion, IAutoMovieResolvedBone, IAutoMovieRigCoordinate, IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { prepareHumanTargetShape } from "../skin-rig/prepareHumanTargetShape";
import { rampSkinSamples } from "./rampSkinSamples";
import { restoreSkinShift } from "./restoreSkinShift";

/** Shapes from rest to the straight limb. Own: with three, the skin between two is straight enough. */
const STEPS: number = 3;
/** Way that the blend has to miss before a joint gets shapes, metres. Own: a millimetre beside a crease shows as a band. */
const SEEN: number = 0.001;
/** A joint that opens by less than this from its rest is bound straight, degrees. */
const STRAIGHT: number = 1;

type IPiece = AutoMovieGeometrySkinning.ISkinBone["pieces"][number];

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
): IAutoMovieMeshMorphTarget[] {
  const { skin, positions, normals, indices } = mesh;
  if (!skin || !normals || !indices) return [];
  const pieces: ReadonlyMap<string, readonly IPiece[]> = new Map(lines.map(({ joint, pieces: own }) => [joint, own]));
  const joints = rig.rig.joints ?? [];
  const parentOf: ReadonlyMap<string, string> = new Map(joints.map(({ parent, child }) => [child, parent]));
  const hinges = joints.flatMap(({ id, parent, child, motion }) => {
    const flexion = motion.type === "axes" ? motion.axes.find((axis) => axis.id === "flexion" && axis.motion === "turn") : undefined;
    if (motion.type !== "axes" || !flexion?.range || motion.axes.some((axis) => axis.id === "abduction")) return [];
    const [above, below] = [pieces.get(parent), pieces.get(child)];
    return above?.length && below?.length ? [{ id, child, range: flexion.range, above, below }] : [];
  });
  if (hinges.length === 0) return [];
  const { poser, rest, place }: IHumanSkinPoser = prepareHumanSkinPoser(rig);
  const shape: ReturnType<typeof prepareHumanTargetShape> = reader ?? prepareHumanTargetShape({ positions, normals, indices });
  const skinInto: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
    AutoMovieGeometrySkinning.prepareSkinMeshInto({ ...mesh, skin: { ...skin, correctives: undefined } }, rest);
  const least: number = leastHumanShift(accuracy);
  const posed: Float64Array = new Float64Array(positions.length);

  return hinges.flatMap(({ id, child, range, above, below }): IAutoMovieMeshMorphTarget[] => {
    const coordinate: IAutoMovieRigCoordinate = { of: id, axis: "flexion" };
    const valueOf = poser.valueOf(coordinate)!;
    const start: number = valueOf(poser.rest);
    /** The bend between the last piece before the joint and the first one after it. */
    const bendAt = (bones: readonly IAutoMovieResolvedBone[]): number => {
      const [from, to]: IAutoMovieVector3[] = [nearestTo(above, below[0]!.from), below[0]!]
        .map((piece, i) => V.normalize(turnBy(i === 0 ? still : moveOf(child, rest, bones).turn, V.subtract(piece.to, piece.from))));
      return angleBetween(from!, to!);
    };
    const bent: number = bendAt(rest);
    const end: number | undefined = [range.least, range.most].filter((value) => Math.abs(value - start) > STRAIGHT)
      .find((value) => bendAt(place([{ coordinate, value }]).bones) < bent - STRAIGHT);
    if (end === undefined) return [];
    const vertices: Int32Array = listOpened(child);
    const kept: Float64Array = Float64Array.from(vertices, (v) => nearestOn([...above, ...below], pointOf(positions, v)).way);
    const matrices: Float64Array = new Float64Array(9 * vertices.length);
    const samples = Array.from({ length: STEPS }, (_, i) => {
      const { posed: taken, bones } = place([{ coordinate, value: start + (end - start) * (i + 1) / STEPS }]);
      const move: IMove = moveOf(child, rest, bones);
      const both: readonly IPiece[] = [...above, ...below.map(({ from, to }) => ({ from: moveBy(move, from), to: moveBy(move, to) }))];
      skinInto(bones, posed, undefined, vertices, undefined, matrices);
      const shift: Float64Array = new Float64Array(positions.length);
      let most: number = 0;
      vertices.forEach((v, k) => {
        const point: IAutoMovieVector3 = pointOf(posed, v);
        const { near, way } = nearestOn(both, point);
        if (way === 0) return;
        const back: IAutoMovieVector3 = V.scale(V.subtract(point, near), kept[k]! / way - 1);
        most = Math.max(most, V.length(back));
        restoreSkinShift(matrices, 9 * k, back.x, back.y, back.z, shift, 3 * v);
      });
      return { value: valueOf(taken), shift, most };
    });
    if (samples.every(({ most }) => most < SEEN)) return [];
    const curves: ReturnType<typeof rampSkinSamples> = rampSkinSamples(start, samples.map(({ value }) => value));
    return samples.map(({ shift }, i): IAutoMovieMeshMorphTarget => ({
      name: `${id}_opening${i + 1}`,
      ...shape(shift, Array.from(vertices).filter((v) => V.length(pointOf(shift, v)) >= least)),
      weight: { factors: [{ coordinate, curve: { points: curves[i]! } }] },
    }));
  });

  /** The points that a joint and what hangs on it move by a part. */
  function listOpened(joint: string): Int32Array {
    const hangs: readonly boolean[] = skin!.joints.map((name) => {
      for (let one: string | undefined = name; one !== undefined; one = parentOf.get(one)) if (one === joint) return true;
      return false;
    });
    const stride: number = skin!.influences ?? 4;
    const vertices: number[] = [];
    for (let v: number = 0; v < positions.length / 3; ++v) {
      let [own, other]: [number, number] = [0, 0];
      for (let k: number = stride * v; k < stride * (v + 1); ++k)
        if (hangs[skin!.boneIndices[k]!]) own += skin!.weights[k]!;
        else other += skin!.weights[k]!;
      if (own > 0 && other > 0) vertices.push(v);
    }
    return Int32Array.from(vertices);
  }
}

/** How a bone moves from its rest: a turn about its joint, which goes to another place. */
interface IMove {
  readonly turn: IAutoMovieQuaternion;
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
}

const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const turnBy = (turn: IAutoMovieQuaternion, way: IAutoMovieVector3): IAutoMovieVector3 => Q.rotateVector(turn, way);
const moveBy = ({ turn, from, to }: IMove, point: IAutoMovieVector3): IAutoMovieVector3 => V.add(to, turnBy(turn, V.subtract(point, from)));
const pointOf = (list: ArrayLike<number>, v: number): IAutoMovieVector3 => ({ x: list[3 * v]!, y: list[3 * v + 1]!, z: list[3 * v + 2]! });

function moveOf(bone: string, rest: readonly IAutoMovieResolvedBone[], bones: readonly IAutoMovieResolvedBone[]): IMove {
  const [before, after]: IAutoMovieResolvedBone[] = [rest, bones].map((all) => all.find((one) => one.bone === bone)!);
  return { turn: Q.multiply(after!.worldRotation, Q.inverse(before!.worldRotation)), from: before!.worldPosition, to: after!.worldPosition };
}

function angleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return 2 * AutoMovieGeometryMath.atan2(V.length(V.subtract(a, b)), V.length(V.add(a, b))) * 180 / Math.PI;
}

/** The piece that ends nearest to a joint. */
function nearestTo(pieces: readonly IPiece[], joint: IAutoMovieVector3): IPiece {
  return pieces.reduce((best, one) => (V.length(V.subtract(one.to, joint)) < V.length(V.subtract(best.to, joint)) ? one : best));
}

/** The nearest place on some pieces and the way to it. */
function nearestOn(pieces: readonly IPiece[], point: IAutoMovieVector3): { readonly near: IAutoMovieVector3; readonly way: number } {
  let [near, way]: [IAutoMovieVector3, number] = [point, Infinity];
  for (const { from, to } of pieces) {
    const along: IAutoMovieVector3 = V.subtract(to, from);
    const square: number = V.dot(along, along);
    const share: number = square === 0 ? 0 : Math.min(1, Math.max(0, V.dot(V.subtract(point, from), along) / square));
    const at: IAutoMovieVector3 = V.addScaled(from, along, share);
    const away: number = V.length(V.subtract(point, at));
    if (away < way) [near, way] = [at, away];
  }
  return { near, way };
}
