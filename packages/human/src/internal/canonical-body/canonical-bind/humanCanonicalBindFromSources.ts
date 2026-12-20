import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootPrior,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadPrior,
  IAutoMovieHumanLimbRest,
  IAutoMovieHumanNeckSource,
  IAutoMovieHumanSkeletonLaw,
} from "@automovie/interface";

import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/rig/AutoMovieHumanCanonicalBind";
import { humanShoulderDatumCreate } from "../../arm/shoulder-datum/humanShoulderDatumCreate";
import { humanFootFrameOf } from "../../foot/foot-frame/humanFootFrameOf";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanEarPlaceAboveTragion } from "../../head/ear-place/humanEarPlaceAboveTragion";
import { humanHeadArcsTragionDrop } from "../../head/head-arcs/humanHeadArcsTragionDrop";
import { HUMAN_HEAD_LANDMARKS_NONE } from "../../head/head-landmarks/HUMAN_HEAD_LANDMARKS_NONE";
import { humanHeadLandmarksAtTragion } from "../../head/head-landmarks/humanHeadLandmarksAtTragion";
import { humanHeadLandmarksCompile } from "../../head/head-landmarks/humanHeadLandmarksCompile";
import { humanHeadLandmarksLayout } from "../../head/head-landmarks/humanHeadLandmarksLayout";
import { humanHeadMedianProfileProfileAt } from "../../head/head-median-profile/humanHeadMedianProfileProfileAt";
import { humanHeadNeckScalarsAxis } from "../../head/head-neck-scalars/humanHeadNeckScalarsAxis";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../../head/head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { humanLimbRestCreate } from "../../kinematics/limb-rest/humanLimbRestCreate";
import { humanSkeletonLawBody } from "../../kinematics/skeleton-law/humanSkeletonLawBody";
import { humanSkeletonLawComplete } from "../../kinematics/skeleton-law/humanSkeletonLawComplete";
import { humanNeckSourceOf } from "../../neck/neck-source/humanNeckSourceOf";

/**
 * Place the stock bind skeleton, heel planes and ear ray station from Human
 * measurements. The calibration frame has +X forward, +Y up and +Z left.
 * Canonical preparation carries the heel with the ankle and the ear ray
 * station with the head pivot.
 *
 * @param original Shared sources before any raw or tree request.
 * @returns Parent-first bind bones, stature, two heel-plane points and the
 * ear ray offset, all in Human calibration millimetres.
 */
export function humanCanonicalBindFromSources(
  original: IAutoMovieHumanBodySources.IOriginal,
): AutoMovieHumanCanonicalBind.IOutput {
  const sex: AutoMovieHumanSex = original.trunkInputs.female
    ? "female"
    : "male";
  const stature: number = original.stature;

  // The neck's axis and the head's landmarks, before any neck or head curve.
  const neck: IAutoMovieHumanNeckSource.IOutput = humanNeckSourceOf(
    original.headInputs,
    original.limbs.legs.scale,
  );
  const plan: IAutoMovieHumanHeadLayout = humanHeadLandmarksLayout(
    humanHeadLandmarksCompile(),
    original.headInputs,
    neck.head,
    neck.scale,
    HUMAN_HEAD_LANDMARKS_NONE,
  );
  const neckBase: AutoMovieVector3Tuple = humanHeadNeckScalarsAxis(plan.neck).point(
    neck.bottom[1],
  );
  const neckRadius: number = plan.neck.radius;
  const tragion: number =
    plan.vertex -
    humanHeadArcsTragionDrop(original.headInputs.head, sex) *
      plan.scale;

  // The shoulder stands on the acromion and the neck's tape radius at the
  // neck base, in place of the detailed figure's solved neck-base path.
  const shoulder: IAutoMovieHumanLimbRest.IShoulder =
    humanShoulderDatumCreate(original.trunkInputs, stature, [
      neckBase[0],
      neckBase[1],
      neckRadius,
    ]);
  const limbs: IAutoMovieHumanLimbRest.IAdmittedOutput =
    humanLimbRestCreate({
      stature,
      arms: original.limbs.arms,
      feet: original.limbs.feet,
      legs: original.limbs.legs,
      sex,
      diagnostics: original.diagnostics,
      shoulder: () => ({ success: true, value: shoulder }),
    });

  // The trunk joints' forward place: the line from the mid-hip to the neck
  // base, given as the two samples the skeleton law interpolates between.
  const pelvis: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.mix(
    limbs.leg("left").hip,
    limbs.leg("right").hip,
    0.5,
  );
  const body: IAutoMovieHumanSkeletonLaw.IOutput =
    humanSkeletonLawBody(
      { stature, diagnostics: original.diagnostics },
      {
        arms: original.limbs.arms,
        feet: original.limbs.feet,
        legs: original.limbs.legs,
        trunk: {
          crotch: original.limbs.crotch,
          shoulder: shoulder.shoulder,
          glenohumeral: shoulder.glenohumeral,
          axis: [
            [pelvis[1], pelvis[0]],
            [neckBase[1], neckBase[0]],
          ],
        },
        sex,
        limbs,
        neckBase,
        neckRadius,
      },
    ).value;

  // The globes sit behind the nasion's skin on the median profile, each at
  // its own opening's lateral place, as the head lane seats them.
  const face: IAutoMovieHumanHeadPrior.IFace =
    HUMAN_HEAD_PRIOR_PRIOR.face;
  const seat: number =
    humanHeadMedianProfileProfileAt(plan, plan.nasion) -
    face.eyeRecess * plan.scale;
  const eyes: IAutoMovieHumanEyeSeat[] = (["left", "right"] as const).map(
    (side: "left" | "right"): IAutoMovieHumanEyeSeat => ({
      side,
      centre: [
        seat - face.marginForward * plan.scale,
        plan.eye + face.globeRise * plan.scale,
        (side === "left" ? 1 : -1) * plan[side].place,
      ],
      radius: face.radius * plan.scale,
    }),
  );
  /** A point on the floor at `[a, u]` of the foot. */
  function floorAt(side: "left" | "right", a: number, u: number): AutoMovieVector3Tuple {
    const leg: IAutoMovieHumanLimbRest.ILeg = limbs.leg(side);
    const frame: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf(
      original.limbs.feet[side],
    );
    const [x, , z]: AutoMovieVector3Tuple = frame.at(a, u, 0);
    return [leg.shift[0] + x, 0, leg.shift[1] + (side === "left" ? z : -z)];
  }
  /** A point on the heel's rear plane at `u` across the foot. */
  function heel(side: "left" | "right", u: number): AutoMovieVector3Tuple {
    return floorAt(side, 0, u);
  }
  /**
   * Each toe's half depth at its distal pad, hallux first: MakeHuman's pad
   * breadth over the toe's shaft, and its depth over breadth there.
   */
  function toeRadii(side: "left" | "right"): number[] {
    const frame: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf(
      original.limbs.feet[side],
    );
    return HUMAN_FOOT_PRIOR_PRIOR.toes.map(
      (t: IAutoMovieHumanFootPrior.IToe): number =>
        0.5 * t.breadth * frame.B * t.pulp * t.depth,
    );
  }
  // The foot's axis runs from the heel's rear plane through the hallux tip.
  const axis: number = HUMAN_FOOT_PRIOR_PRIOR.toes[0]!.tip[1];
  const middle: number = HUMAN_FOOT_PRIOR_PRIOR.heel;
  return {
    bones: humanSkeletonLawComplete(
      body,
      {
        skeleton: {
          neckBase,
          occiput: [plan.centre, tragion, 0],
          crown: [plan.centre, plan.vertex, 0],
          neckRadius,
        },
        eyes,
      },
      stature,
    ).bones,
    stature,
    heels: { left: heel("left", axis), right: heel("right", axis) },
    heelMiddles: { left: heel("left", middle), right: heel("right", middle) },
    toeRadii: { left: toeRadii("left"), right: toeRadii("right") },
    // ANSUR II's foot breadth is across the metatarsal heads: the plan's
    // whole breadth at the first head.
    ballMiddles: {
      left: floorAt("left", HUMAN_FOOT_PRIOR_PRIOR.first, 0.5),
      right: floorAt("right", HUMAN_FOOT_PRIOR_PRIOR.first, 0.5),
    },
    ballBreadths: {
      left: original.limbs.feet.left.breadth,
      right: original.limbs.feet.right.breadth,
    },
    earRayOffset: [
      humanHeadLandmarksAtTragion(plan, tragion).landmarks.tragion[0] -
        plan.centre,
      humanEarPlaceAboveTragion(original.headInputs.head.earPair.right, sex) *
        plan.scale,
      0,
    ],
  };
}
