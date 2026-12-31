import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySkinOffsetOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryUnitStepOperations,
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
  partners?: Int32Array,
): IAutoMovieMeshMorphTarget[] {
  const { skin, positions, normals, indices } = mesh;
  if (!skin || !normals || !indices) return [];
  const joints = rig.rig.joints ?? [];
  const turnsBy = (
    { motion }: (typeof joints)[number],
    ...names: readonly string[]
  ): boolean =>
    motion.type === "axes" &&
      names.every((name) => motion.axes.some(({ id }) => id === name));
  // A helper that shares the twist of a bone hangs on it as well, but does not bend.
  const parentOf = new Map<string, string>();
  const bending = new Map<string, string>();
  for (const one of joints) {
    const { parent, child } = one;
    parentOf.set(child, parent);
    if (!bending.has(parent) && turnsBy(one, "flexion")) bending.set(parent, child);
  }
  const turning = joints.flatMap((one) => {
    const below: string | undefined = bending.get(one.child);
    if (!turnsBy(one, "flexion", "abduction") || below === undefined || one.motion.type !== "axes")
      return [];
    const abduction = one.motion.axes.find(({ id }) => id === "abduction")!;
    return [
      {
        id: one.id,
        parent: one.parent,
        child: one.child,
        end: bending.get(below) ?? below,
        axes: one.motion.axes,
        axis: abduction,
        range: abduction.range ?? null,
      },
    ];
  });
  if (turning.length < 2) return [];
  const { poser, rest, place, mirrored: pairedLimits, blend: skinInto } = prepared ??
    prepareBodyTargetPoser(mesh, rig);
  const wayOf = ({ child, end }: (typeof turning)[number]): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(
        boneOf(rest, end).worldPosition,
        boneOf(rest, child).worldPosition,
      ),
    );
  // The trunk goes the other way than the legs, and the arms go apart. In a row of fingers each one has more than one beside it.
  const limbs = turning.flatMap((one) => {
    const beside = turning.filter(
      (other) => other.parent === one.parent && other !== one && AutoMovieGeometryVector3.dot(wayOf(one), wayOf(other)) > BESIDE,
    );
    return beside.length === 1 ? [{ ...one, other: beside[0]!.child }] : [];
  });
  if (limbs.length === 0) return [];
  const shape: ReturnType<typeof prepareHumanTargetShape> = reader ??
    prepareHumanTargetShape({ positions, normals, indices });
  const least: number = leastHumanShift(accuracy);
  const posed: Float64Array = new Float64Array(positions.length);
  // Shared scratch across all limbs; cleared only over each limb's active vertices.
  const whole: Float64Array = new Float64Array(positions.length);
  const fullPartners: Int32Array | undefined =
    partners !== undefined && partners.length === positions.length / 3
      ? partners
      : undefined;
  const solved: Map<string, {
    readonly worldAxis: IAutoMovieVector3 | undefined;
    readonly from: IAutoMovieVector3;
    readonly tip: IAutoMovieVector3;
    readonly lean: number;
    readonly start: number;
    readonly closingWay: number;
    readonly upright: number;
    readonly range: { readonly least: number; readonly most: number } | null;
    readonly vertices: Int32Array;
    readonly values: readonly number[];
    readonly targets: readonly IAutoMovieMeshMorphTarget[];
  }> = new Map();

  const hung: ReturnType<typeof listHungVertices> = listHungVertices(
    skin,
    parentOf,
    limbs.map(({ child }) => child),
    "shared",
  );

  return limbs.flatMap((
    { id, child, other, end, axes, axis, range },
    limb,
  ): IAutoMovieMeshMorphTarget[] => {
    if (hung[limb]!.shared.length === 0) return [];
    const [from, beside, tip]: IAutoMovieVector3[] = [child, other, end].map((
      link,
    ) => boneOf(rest, link).worldPosition);
    const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(from!, beside!), 1 / 2);
    const out: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(from!, beside!));
    /** Way of a point from the middle to the side of this limb. */
    const asideOf = (point: IAutoMovieVector3): number => AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(point, middle), out);
    const long: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(tip!, from!);
    const across: number = AutoMovieGeometryVector3.dot(long, out);
    const lean: number = AutoMovieGeometryMath.atan2(across, AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(long, out, -across))) * 180 / Math.PI;
    if (lean <= 0) return [];
    const coordinate: IAutoMovieRigCoordinate = { of: id, axis: "abduction" };
    const valueOf = poser.valueOf(coordinate)!;
    const start: number = valueOf(poser.rest);
    const bend: IAutoMovieRigCoordinate = { of: id, axis: "flexion" };
    const upright: number = poser.valueOf(bend)!(poser.rest);
    // Choose the closing sign from the instantaneous velocity `worldAxis x long` of the limb tip
    // at rest, avoiding a throwaway full rig pose in the opposite direction.
    const turn = restTurnAxis(poser, id, axes, axis, boneOf(rest, child).worldRotation);
    const worldAxis = turn.atChild ? turn.direction : undefined;
    const closingWay: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(turn.direction, long), out) < 0 ? lean : -lean;

    // Skin on this side that the limb carries in part and that faces the other limb.
    const vertices: Int32Array = Int32Array.from(hung[limb]!.shared.filter((
      v,
    ) => AutoMovieGeometryVector3.dot(pointOf(normals, v), out) < 0 && asideOf(pointOf(positions, v)) > 0));
    if (vertices.length === 0) return [];
    if (fullPartners !== undefined) {
      const mirror: string | undefined = mirrorBoneName(id);
      const prior = mirror === undefined ? undefined : solved.get(mirror);
      if (prior !== undefined) {
        const signRatio: number = Math.sign(closingWay) * Math.sign(prior.closingWay);
        const rangesMatch: boolean =
          (range === null && prior.range === null) ||
          (range !== null && prior.range !== null && (
            signRatio > 0
              ? Math.abs(range.least - prior.range.least) <= 1e-6 && Math.abs(range.most - prior.range.most) <= 1e-6
              : Math.abs(range.least + prior.range.most) <= 1e-6 && Math.abs(range.most + prior.range.least) <= 1e-6
          ));
        if (
          other === mirror &&
          rangesMatch &&
          isSagittalMirrorVec(from!, prior.from) &&
          isSagittalMirrorVec(tip!, prior.tip) &&
          Math.abs(lean - prior.lean) <= 1e-6 &&
          Math.abs(Math.abs(closingWay) - Math.abs(prior.closingWay)) <= 1e-6 &&
          Math.abs(start - signRatio * prior.start) <= 1e-6 &&
          Math.abs(upright - prior.upright) <= 1e-6 &&
          pairedLimits(mirror!, id) &&
          isMirroredBodyTurn(prior, worldAxis, signRatio, vertices, skin, positions, normals, fullPartners)
        ) {
          if (prior.targets.length === 0) return [];
          const mirroredValues: number[] = prior.values.map(
            (v) => start + signRatio * (v - prior.start),
          );
          const curves: ReturnType<typeof rampSkinSamples> = rampSkinSamples(
            start,
            mirroredValues,
          );
          const reflected: (IAutoMovieMeshMorphTarget | undefined)[] = prior.targets.map(
            (target, i): IAutoMovieMeshMorphTarget | undefined => {
              const shapeMirrored = reflectHumanShape(target, fullPartners);
              if (shapeMirrored === undefined) return undefined;
              return {
                name: `${id}_closing${i + 1}`,
                ...shapeMirrored,
                weight: {
                  factors: [
                    { coordinate, curve: { points: curves[i]! } },
                    { coordinate: bend, curve: { points: [[-APART, 0], [0, 1], [APART, 0]].map((
                      [source, output],
                    ) => ({ source: upright + source!, output: output! })) } },
                  ],
                },
              };
            },
          );
          if (reflected.every((t): t is IAutoMovieMeshMorphTarget => t !== undefined))
            return reflected;
        }
      }
    }

    const matrices: Float64Array = new Float64Array(9 * vertices.length);
    const sampleTurn = (turn: number): { value: number; shift: Float64Array; most: number } => {
      const { posed: taken, bones }: IHumanPlacedRig = place([{ coordinate, value: start + turn * closingWay }]);
      const [before, after]: IAutoMovieResolvedBone[] = [boneOf(rest, child), boneOf(bones, child)];
      const by: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(after!.worldRotation, AutoMovieGeometryQuaternion.inverse(before!.worldRotation));
      skinInto(bones, posed, undefined, vertices, undefined, matrices);
      const shift: Float64Array = new Float64Array(3 * vertices.length);
      let most: number = 0;
      vertices.forEach((v, k) => {
        const carried: IAutoMovieVector3 = AutoMovieGeometryVector3.add(after!.worldPosition, AutoMovieGeometryQuaternion.rotateVector(by, AutoMovieGeometryVector3.subtract(pointOf(positions, v), before!.worldPosition)));
        const share: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, FACING, -AutoMovieGeometryVector3.dot(pointOf(normals, v), out));
        const way: number = share * Math.min(0, Math.max(0, asideOf(carried)) - asideOf(pointOf(posed, v)));
        most = Math.max(most, -way);
        AutoMovieGeometrySkinOffsetOperations.restoreSkinOffset(matrices, 9 * k, way * out.x, way * out.y, way * out.z, shift, 3 * k);
      });
      return { value: valueOf(taken), shift, most };
    };
    const lastIndex: number = TURNS.length - 1;
    const lastSample = sampleTurn(TURNS[lastIndex]!);
    if (lastSample.most < SEEN) {
      if (fullPartners !== undefined) solved.set(id, { worldAxis, from: from!, tip: tip!, lean, start, closingWay, upright, range, vertices, values: [], targets: [] });
      return [];
    }
    const samples = new Array<{ value: number; shift: Float64Array; most: number }>(TURNS.length);
    samples[lastIndex] = lastSample;
    for (let i: number = 0; i < lastIndex; ++i) samples[i] = sampleTurn(TURNS[i]!);
    const values: readonly number[] = samples.map(({ value }) => value);
    const curves: ReturnType<typeof rampSkinSamples> = rampSkinSamples(start, values);
    const targets: IAutoMovieMeshMorphTarget[] = samples.map(({ shift }, i): IAutoMovieMeshMorphTarget => ({
      name: `${id}_closing${i + 1}`,
      ...shape(spreadSkinShift(shift, vertices, whole), Array.from(vertices).filter((
        v,
      ) => AutoMovieGeometryVector3.length(pointOf(whole, v)) >= least)),
      weight: {
        factors: [
          { coordinate, curve: { points: curves[i]! } },
          { coordinate: bend, curve: { points: [[-APART, 0], [0, 1], [APART, 0]].map((
            [source, output],
          ) => ({ source: upright + source!, output: output! })) } },
        ],
      },
    }));
    for (const v of vertices) whole.fill(0, 3 * v, 3 * v + 3);
    if (fullPartners !== undefined) solved.set(id, { worldAxis, from: from!, tip: tip!, lean, start, closingWay, upright, range, vertices, values, targets });
    return targets;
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
