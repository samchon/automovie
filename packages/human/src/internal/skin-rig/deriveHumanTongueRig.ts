import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieAngleRange,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHumanTongueMotion,
  IAutoMovieHumanTonguePose,
  IAutoMovieHumanTongueRest,
} from "@automovie/interface";

import type { IHumanTongueSection } from "../head/mouth-construction/IHumanTongueSection";
import { humanTongueSections } from "../head/mouth-construction/humanTongueSections";
import { readHumanTongueSection } from "../head/mouth-construction/readHumanTongueSection";
import { humanSkeletonMathFromAxisAngle } from "../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import { HUMAN_TONGUE_METAHUMAN } from "./HUMAN_TONGUE_METAHUMAN";
import type { IHumanTongueMetaHuman } from "./IHumanTongueMetaHuman";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import { projectHumanSkinWeights } from "./projectHumanSkinWeights";
import { smoothstep5 } from "./smoothstep5";

/**
 * Derive a Human's tongue helpers from MetaHuman's tongue joints: where they
 * sit, how each tongue pose field and ARKit's `tongueOut` move them, and how
 * they weigh the tongue.
 *
 * Each helper sits in the tongue's rest sections (`humanTongueSections`) at
 * its MetaHuman joint's tongue coordinates, the station read on this tongue's
 * length from its tip, and its rest frame is the joint's turned by the head's
 * turn (`IHumanJawRig.headTurn`), so each helper's local axes are its joint's
 * and a joint row turns the helper as RigLogic turns the joint: the helper's
 * flexion, abduction and twist turn about the joint's local X, Y and Z, which
 * the engine composes nearest the bone first (`Rz Ry Rx`). A row's slide is in
 * the parent's frame, scaled by this tongue's length over MetaHuman's.
 *
 * Each axis's range and slide box is the widest the fields reach together,
 * the sum over the fields of each field's farthest reach either way, so the
 * clamp keeps every field's full motion and only stops a sum past them all.
 *
 * A tongue point's weight on each joint is MetaHuman's separable law
 * (`IHumanTongueMetaHuman.IWeight`) at the point's station and phase. The
 * right side reads the left's laws mirrored. Interpolate linearly along
 * the tongue and by quintic smoothstep around each section. Its zero
 * first and second derivatives at the dorsum preserve the rest section's
 * tangent and curvature under a symmetric slide. A linear phase made a
 * crease where the two sides met.
 * Derived from sparsemax (Martins and Astudillo 2016, section 2.2,
 * docs/sources/sparsemax.md). Normalize by the positive excess over
 * the fifth weight. Its normalized value is then the simplex projection
 * threshold. Both contenders vanish when exchanging fourth place. With
 * five equal maxima no positive excess exists, so the regular mirror-aware
 * four-slot selection chooses between equally weighted helpers.
 *
 * @param tongue The tongue at rest, millimetres.
 * @param headTurn The head's turn from MetaHuman's about +Z, degrees.
 * @param jaw The jaw bone's rest world place, metres, and turn.
 * @param law MetaHuman's tongue rig.
 * @returns The helpers under `jaw`, their motions and the tongue's weights.
 */
export function deriveHumanTongueRig(
  tongue: IAutoMovieHumanTongueRest,
  headTurn: number,
  jaw: {
    position: readonly number[];
    rotation: AutoMovieQuaternionTuple;
  },
  law: IHumanTongueMetaHuman = HUMAN_TONGUE_METAHUMAN,
): IHumanTongueRig {
  const sections: IHumanTongueSection[] = humanTongueSections(tongue);
  const length: number = tongue.tip - tongue.back;
  const scale: number = length / law.length;
  const z: AutoMovieVector3Tuple = [0, 0, 1];
  const inverse = (q: AutoMovieQuaternionTuple): AutoMovieQuaternionTuple => [
    -q[0],
    -q[1],
    -q[2],
    q[3],
  ];
  const right = (helper: AutoMovieSkinHelperBone): AutoMovieSkinHelperBone =>
    helper.replace(/^left/, "right") as AutoMovieSkinHelperBone;

  // Each helper's rest world place (metres) and turn, the left mirrored.
  interface IPlaced {
    joint: IHumanTongueMetaHuman.IJoint;
    helper: AutoMovieSkinHelperBone;
    parent: AutoMovieSkinJoint;
    position: AutoMovieVector3Tuple;
    rotation: AutoMovieQuaternionTuple;
  }
  const placed: IPlaced[] = law.joints.flatMap(
    (joint: IHumanTongueMetaHuman.IJoint): IPlaced[] => {
      const share: number = 1 - (joint.station * law.axis) / law.length;
      const section: IHumanTongueSection = readHumanTongueSection(
        sections,
        share,
      );
      const bottom: number = section.centre - section.down;
      const top: number = section.centre + section.up;
      const at = (lateral: number): IPlaced => ({
        joint,
        helper: lateral > 0 ? right(joint.helper) : joint.helper,
        parent:
          lateral > 0 && joint.parent !== "jaw"
            ? right(joint.parent as AutoMovieSkinHelperBone)
            : joint.parent,
        position: [
          (tongue.back + share * length) / 1000,
          (bottom + joint.vertical * (top - bottom)) / 1000,
          (lateral * section.half) / 1000,
        ],
        rotation: humanSkeletonMathFromAxisAngle(z, headTurn + joint.pitch),
      });
      return joint.lateral === 0
        ? [at(0)]
        : [at(joint.lateral), at(-joint.lateral)];
    },
  );
  const byHelper: Map<AutoMovieSkinJoint, IPlaced> = new Map(
    placed.map((p: IPlaced): [AutoMovieSkinJoint, IPlaced] => [p.helper, p]),
  );
  const frameOf = (
    joint: AutoMovieSkinJoint,
  ): { position: readonly number[]; rotation: AutoMovieQuaternionTuple } =>
    joint === "jaw" ? jaw : byHelper.get(joint)!;

  // A slide row is in the parent's frame: a child's parent frame is its
  // MetaHuman parent's, turned by the head; the root's MetaHuman parent,
  // FACIAL_C_TeethLower, stands square in the head.
  const slideFrame = (p: IPlaced): AutoMovieQuaternionTuple =>
    p.parent === "jaw"
      ? humanSkeletonMathMultiply(
          inverse(jaw.rotation),
          humanSkeletonMathFromAxisAngle(z, headTurn),
        )
      : [0, 0, 0, 1];

  // Motions, the right mirrored from the left: abduction, twist and the
  // slide's Z change sign, and so does a field that turns toward a side.
  const sided: ReadonlySet<keyof IAutoMovieHumanTonguePose> = new Set([
    "lateral",
    "tipLateral",
    "roll",
  ]);
  const motions: IAutoMovieHumanTongueMotion[] = [];
  for (const row of law.motions) {
    const p: IPlaced = byHelper.get(row.helper)!;
    const emit = (
      helper: AutoMovieSkinHelperBone,
      direction: 1 | -1,
      side: 1 | -1,
    ): void => {
      const [flexion, abduction, twist, x, y, sz] = row.values;
      const slide: AutoMovieVector3Tuple = humanSkeletonMathRotate(
        slideFrame(p),
        [
          (x * scale) / 1000,
          (y * scale) / 1000,
          (side * sz * scale) / 1000,
        ],
      );
      motions.push({
        field: row.field,
        direction,
        joint: helper,
        flexion,
        abduction: side * abduction,
        twist: side * twist,
        translation: { x: slide[0], y: slide[1], z: slide[2] },
      });
    };
    emit(row.helper, row.direction, 1);
    if (row.helper.startsWith("left"))
      emit(
        right(row.helper),
        sided.has(row.field) ? (-row.direction as 1 | -1) : row.direction,
        -1,
      );
  }

  const helpers: IAutoMovieHelperBone[] = placed.map(
    (p: IPlaced): IAutoMovieHelperBone => {
      const parent = frameOf(p.parent);
      const back: AutoMovieQuaternionTuple = inverse(parent.rotation);
      const offset: AutoMovieVector3Tuple = humanSkeletonMathRotate(back, [
        p.position[0] - parent.position[0]!,
        p.position[1] - parent.position[1]!,
        p.position[2] - parent.position[2]!,
      ]);
      const local: AutoMovieQuaternionTuple = humanSkeletonMathMultiply(
        back,
        p.rotation,
      );
      const own: IAutoMovieHumanTongueMotion[] = motions.filter(
        (m: IAutoMovieHumanTongueMotion): boolean => m.joint === p.helper,
      );
      const reach = (
        read: (m: IAutoMovieHumanTongueMotion) => number,
      ): IAutoMovieAngleRange | null => {
        let min: number = 0;
        let max: number = 0;
        for (const field of new Set(
          own.map((m: IAutoMovieHumanTongueMotion) => m.field),
        )) {
          const values: number[] = own
            .filter((m: IAutoMovieHumanTongueMotion): boolean => m.field === field)
            .map(read);
          min += Math.min(0, ...values);
          max += Math.max(0, ...values);
        }
        return min === 0 && max === 0 ? null : { min, max };
      };
      const slide = (key: "x" | "y" | "z"): IAutoMovieAngleRange =>
        reach((m: IAutoMovieHumanTongueMotion): number => m.translation![key]) ?? {
          min: 0,
          max: 0,
        };
      const [sx, sy, sz] = [slide("x"), slide("y"), slide("z")];
      return {
        bone: p.helper,
        parent: p.parent,
        rest: {
          translation: { x: offset[0], y: offset[1], z: offset[2] },
          rotation: { x: local[0], y: local[1], z: local[2], w: local[3] },
          scale: { x: 1, y: 1, z: 1 },
        },
        constraint: {
          flexion: reach((m: IAutoMovieHumanTongueMotion): number => m.flexion),
          abduction: reach(
            (m: IAutoMovieHumanTongueMotion): number => m.abduction,
          ),
          twist: reach((m: IAutoMovieHumanTongueMotion): number => m.twist),
        },
        slide: {
          min: { x: sx.min, y: sy.min, z: sz.min },
          max: { x: sx.max, y: sy.max, z: sz.max },
        },
        axes: {
          flexion: { x: 0, y: 0, z: -1 },
          abduction: { x: 0, y: 1, z: 0 },
          twist: { x: 1, y: 0, z: 0 },
        },
      };
    },
  );

  // ARKit tongueOut: each control it sets at its weight.
  const expressionJoints: IAutoMovieExpressionJoint[] = [];
  for (const p of placed) {
    const sum: number[] = [0, 0, 0, 0, 0, 0];
    for (const [field, weight] of Object.entries(law.tongueOut) as [
      keyof IAutoMovieHumanTonguePose,
      number,
    ][])
      for (const m of motions)
        if (
          m.joint === p.helper &&
          m.field === field &&
          m.direction === Math.sign(weight)
        ) {
          const w: number = Math.abs(weight);
          sum[0] += w * m.flexion;
          sum[1] += w * m.abduction;
          sum[2] += w * m.twist;
          sum[3] += w * m.translation!.x;
          sum[4] += w * m.translation!.y;
          sum[5] += w * m.translation!.z;
        }
    if (sum.every((v: number): boolean => v === 0)) continue;
    expressionJoints.push({
      channel: "tongueOut",
      joint: p.helper,
      flexion: sum[0]!,
      abduction: sum[1]!,
      twist: sum[2]!,
      translation: { x: sum[3]!, y: sum[4]!, z: sum[5]! },
    });
  }

  // Each bin's mean lies at its centre.
  const station = (bins: readonly number[], s: number): number => {
    const t: number = Math.min(
      bins.length - 1,
      Math.max(0, s * bins.length - 0.5),
    );
    const k: number = Math.min(bins.length - 2, Math.floor(t));
    return bins[k]! + (t - k) * (bins[k + 1]! - bins[k]!);
  };
  const phase = (bins: readonly number[], degrees: number): number => {
    const t: number = ((degrees / 45) % 8 + 8) % 8;
    const k: number = Math.floor(t);
    return bins[k % 8]! + smoothstep5(t - k) * (bins[(k + 1) % 8]! - bins[k % 8]!);
  };
  const largest: Float64Array = new Float64Array(5);
  return {
    helpers,
    motions,
    expressionJoints,
    weigh(point: readonly number[]): Map<AutoMovieSkinJoint, number> {
      const share: number = (point[0]! * 1000 - tongue.back) / length;
      const section: IHumanTongueSection = readHumanTongueSection(
        sections,
        share,
      );
      const s: number = ((1 - share) * law.length) / law.axis;
      // The phase atan2(2 v - 1, l) with v = (y - bottom) / (top - bottom)
      // and l = z / half, cleared of both divisions, which vanish at the ends.
      const y: number = point[1]! * 1000;
      const deep: number = section.up + section.down;
      const rise: number =
        (2 * (y - section.centre) + section.down - section.up) * section.half;
      const across: number = point[2]! * 1000 * deep;
      // An end's point has no section to take a phase in; it stands on the
      // midline, read as the dorsum's phase, which both sides share.
      const angle: number =
        rise === 0 && across === 0
          ? 90
          : (Math.atan2(rise, across) * 180) / Math.PI;
      const weights: Map<AutoMovieSkinJoint, number> = new Map();
      const add = (joint: AutoMovieSkinJoint, w: number): void => {
        if (w > 0) weights.set(joint, (weights.get(joint) ?? 0) + w);
      };
      for (const weight of law.weights) {
        const along: number = station(weight.station, s) / weight.mean;
        add(weight.joint, along * phase(weight.phase, angle));
        if (weight.left)
          add(
            weight.joint.startsWith("left")
              ? right(weight.joint as AutoMovieSkinHelperBone)
              : weight.joint,
            along * phase(weight.phase, 180 - angle),
          );
      }
      projectHumanSkinWeights(weights, largest);
      return weights;
    },
  };
}

