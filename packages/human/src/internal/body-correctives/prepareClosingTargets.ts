import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as U,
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
import { listHungVertices } from "./listHungVertices";
import { prepareBodyTargetPoser } from "./prepareBodyTargetPoser";
import { rampSkinSamples } from "./rampSkinSamples";
import { restoreSkinShift } from "./restoreSkinShift";
import { spreadSkinShift } from "./spreadSkinShift";

/** Turns at which a shape is made, against the one that brings the end of the limb under its joint. Own: beyond twice that the limbs cross. */
const TURNS: readonly number[] = [0.5, 1, 2];
/** Way that the skin has to come in before a limb gets shapes, metres. Own: twice that is the light between two limbs that shows as a line. */
const SEEN: number = 0.0005;
/** Flexion from rest at which two limbs no longer lie side by side, degrees. ESTIMATE from the thighs of a long step. */
const APART: number = 30;
/** Cosine between the ways of two limbs over which they lie side by side at rest. Own: 30 degrees, for the legs of a person stand some 7 apart. */
const BESIDE: number = 0.866;
/**
 * Skin whose normal goes to the other limb by this much comes in wholly. Own: 45 degrees. The flat inner side of a thigh ends in two
 * corners, and at their 30 degrees the square of this cosine left a quarter of the way open.
 */
const FACING: number = Math.SQRT1_2;

/**
 * Shape the skin between two limbs that hang side by side and close, such as the thighs of a standing person.
 *
 * Both are bound apart and close by a turn about their joints. The skin between them still follows the trunk by a part there,
 * because a seated thigh needs a wide way to fold over, so it comes in by a part alone and light shows between the limbs. Here
 * each point that faces the other limb comes in as its limb does, but no farther than the middle, where it meets the other one.
 *
 * It holds for every two joints of one bone that turn by flexion and abduction and carry two limbs side by side, each of two
 * bones or more. Where one limb is bent forward, they no longer lie so, and the shapes fade out.
 *
 * @param mesh The skinned rest mesh with its normals.
 * @param rig The rig that the skin follows.
 * @param accuracy The greatest error of a point that is allowed, metres.
 * @param reader The target reader of this rest surface.
 */
export function prepareClosingTargets(
  mesh: IAutoMovieMesh, rig: IAutoMovieSkinRig, accuracy: number, reader?: ReturnType<typeof prepareHumanTargetShape>,
  prepared?: ReturnType<typeof prepareBodyTargetPoser>,
): IAutoMovieMeshMorphTarget[] {
  const { skin, positions, normals, indices } = mesh;
  if (!skin || !normals || !indices) return [];
  const joints = rig.rig.joints ?? [];
  const parentOf: ReadonlyMap<string, string> = new Map(
    joints.map(({ parent, child }) => [child, parent]),
  );
  const turnsBy = (
    { motion }: (typeof joints)[number],
    ...names: readonly string[]
  ): boolean =>
    motion.type === "axes" &&
      names.every((name) => motion.axes.some(({ id }) => id === name));
  // A helper that shares the twist of a bone hangs on it as well, but does not bend.
  const nextOf = (link: string): string | undefined => joints.find(
    (one) => one.parent === link && turnsBy(one, "flexion"),
  )?.child;
  const turning = joints.flatMap((one) => {
    const below: string | undefined = nextOf(one.child);
    if (!turnsBy(one, "flexion", "abduction") || below === undefined || one.motion.type !== "axes")
      return [];
    const abduction = one.motion.axes.find(({ id }) => id === "abduction")!;
    return [
      {
        id: one.id,
        parent: one.parent,
        child: one.child,
        end: nextOf(below) ?? below,
        axis: abduction.direction,
      },
    ];
  });
  if (turning.length < 2) return [];
  const { poser, rest, place, blend: skinInto } = prepared ??
    prepareBodyTargetPoser(mesh, rig);
  const wayOf = ({ child, end }: (typeof turning)[number]): IAutoMovieVector3 =>
    V.normalize(
      V.subtract(
        boneOf(rest, end).worldPosition,
        boneOf(rest, child).worldPosition,
      ),
    );
  // The trunk goes the other way than the legs, and the arms go apart. In a row of fingers each one has more than one beside it.
  const limbs = turning.flatMap((one) => {
    const beside = turning.filter(
      (other) => other.parent === one.parent && other !== one && V.dot(wayOf(one), wayOf(other)) > BESIDE,
    );
    return beside.length === 1 ? [{ ...one, other: beside[0]!.child }] : [];
  });
  if (limbs.length === 0) return [];
  const shape: ReturnType<typeof prepareHumanTargetShape> = reader ??
    prepareHumanTargetShape({ positions, normals, indices });
  const least: number = leastHumanShift(accuracy);
  const posed: Float64Array = new Float64Array(positions.length);

  const hung: ReturnType<typeof listHungVertices> = listHungVertices(
    skin,
    parentOf,
    limbs.map(({ child }) => child),
  );

  return limbs.flatMap((
    { id, child, other, end, axis },
    limb,
  ): IAutoMovieMeshMorphTarget[] => {
    if (hung[limb]!.shared.length === 0) return [];
    const [from, beside, tip]: IAutoMovieVector3[] = [child, other, end].map((
      link,
    ) => boneOf(rest, link).worldPosition);
    const middle: IAutoMovieVector3 = V.scale(V.add(from!, beside!), 1 / 2);
    const out: IAutoMovieVector3 = V.normalize(V.subtract(from!, beside!));
    /** Way of a point from the middle to the side of this limb. */
    const asideOf = (point: IAutoMovieVector3): number => V.dot(V.subtract(point, middle), out);
    const long: IAutoMovieVector3 = V.subtract(tip!, from!);
    const across: number = V.dot(long, out);
    const lean: number = AutoMovieGeometryMath.atan2(across, V.length(V.addScaled(long, out, -across))) * 180 / Math.PI;
    if (lean <= 0) return [];
    const coordinate: IAutoMovieRigCoordinate = { of: id, axis: "abduction" };
    const valueOf = poser.valueOf(coordinate)!;
    const start: number = valueOf(poser.rest);
    // Skin on this side that the limb carries in part and that faces the other limb.
    const vertices: Int32Array = Int32Array.from(hung[limb]!.shared.filter((
      v,
    ) => V.dot(pointOf(normals, v), out) < 0 && asideOf(pointOf(positions, v)) > 0));
    if (vertices.length === 0) return [];
    // Choose the closing sign from the instantaneous velocity `worldAxis x long` of the limb tip
    // at rest, avoiding a throwaway full rig pose in the opposite direction.
    const worldAxis: IAutoMovieVector3 = Q.rotateVector(boneOf(rest, child).worldRotation, axis);
    const closingWay: number = V.dot(V.cross(worldAxis, long), out) < 0 ? lean : -lean;
    const matrices: Float64Array = new Float64Array(9 * vertices.length);
    const samples = TURNS.map((turn) => {
      const { posed: taken, bones }: IHumanPlacedRig = place([{ coordinate, value: start + turn * closingWay }]);
      const [before, after]: IAutoMovieResolvedBone[] = [boneOf(rest, child), boneOf(bones, child)];
      const by: IAutoMovieQuaternion = Q.multiply(after!.worldRotation, Q.inverse(before!.worldRotation));
      skinInto(bones, posed, undefined, vertices, undefined, matrices);
      const shift: Float64Array = new Float64Array(3 * vertices.length);
      let most: number = 0;
      vertices.forEach((v, k) => {
        const carried: IAutoMovieVector3 = V.add(after!.worldPosition, Q.rotateVector(by, V.subtract(pointOf(positions, v), before!.worldPosition)));
        const share: number = U.smoothstepBetween(0, FACING, -V.dot(pointOf(normals, v), out));
        const way: number = share * Math.min(0, Math.max(0, asideOf(carried)) - asideOf(pointOf(posed, v)));
        most = Math.max(most, -way);
        restoreSkinShift(matrices, 9 * k, way * out.x, way * out.y, way * out.z, shift, 3 * k);
      });
      return { value: valueOf(taken), shift, most };
    });
    if (samples.every(({ most }) => most < SEEN)) return [];
    const curves: ReturnType<typeof rampSkinSamples> = rampSkinSamples(start, samples.map((
      { value },
    ) => value));
    const bend: IAutoMovieRigCoordinate = { of: id, axis: "flexion" };
    const upright: number = poser.valueOf(bend)!(poser.rest);
    // The reader wants the shift of every vertex. The samples of a limb write the same ones, so they take turns in one list.
    const whole: Float64Array = new Float64Array(positions.length);
    return samples.map(({ shift }, i): IAutoMovieMeshMorphTarget => ({
      name: `${id}_closing${i + 1}`,
      ...shape(spreadSkinShift(shift, vertices, whole), Array.from(vertices).filter((
        v,
      ) => V.length(pointOf(whole, v)) >= least)),
      weight: {
        factors: [
          { coordinate, curve: { points: curves[i]! } },
          { coordinate: bend, curve: { points: [[-APART, 0], [0, 1], [APART, 0]].map((
            [source, output],
          ) => ({ source: upright + source!, output: output! })) } },
        ],
      },
    }));
  });
}

const boneOf = (
  bones: readonly IAutoMovieResolvedBone[],
  link: string,
): IAutoMovieResolvedBone => bones.find(({ bone }) => bone === link)!;
const pointOf = (list: ArrayLike<number>, v: number): IAutoMovieVector3 => ({
  x: list[3 * v]!,
  y: list[3 * v + 1]!,
  z: list[3 * v + 2]!,
});
