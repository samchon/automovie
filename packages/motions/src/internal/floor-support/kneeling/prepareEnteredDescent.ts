import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPosture,
} from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { placeHumanActionResult } from "../../action-preparation/placeHumanActionResult";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { preserveHumanSettlement } from "../../part-composition/preserveHumanSettlement";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import { planKneel } from "./planKneel";
import { unavailable } from "./unavailable";

/** Prepare the quiet reverse lunge anchored to the displayed front plant. */
export function prepareEnteredDescent(
  context: IAutoMovieMotionHumanActionContext,
  lead: AutoMovieHumanSide,
  hold: number,
  end: number,
  display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const front: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const knee: IAutoMovieMotionHumanEntryState.ISupport | undefined = entry.supports.find(
    ({ part }): boolean => part === `${lead}LowerLeg`,
  );
  const feet: IAutoMovieMotionHumanEntryState.ISupport[] = entry.supports.filter(
    ({ part, kind }): boolean =>
      kind === "plant" && (part === "leftFoot" || part === "rightFoot"),
  );
  const linear: number = AutoMovieCoreVector3.length(entry.velocity.linear);
  const angular: number = AutoMovieCoreVector3.length(entry.velocity.angular);
  const attitude: number = (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE *
    Math.PI) /
    180;
  if (
    entry.supports.length !== 3 ||
    entry.supports.some(({ support }): boolean =>
      support.kind !== "ground" || (support.height ?? 0) !== 0,
    ) ||
    knee?.kind !== "bear" ||
    knee.load !== undefined ||
    knee.material?.bone !== knee.part ||
    Math.abs(knee.material.clearance) > AutoMovieCoreFilmTolerance.SITE ||
    !entry.feet.left.planted ||
    !entry.feet.right.planted ||
    feet.length !== 2 ||
    feet[0]!.part === feet[1]!.part ||
    feet.some(({ socket, load, material }): boolean =>
      socket !== undefined || load !== undefined || material !== undefined,
    ) ||
    entry.holds.left !== undefined ||
    entry.holds.right !== undefined ||
    linear * end > AutoMovieCoreFilmTolerance.REFINEMENT ||
    angular * end > attitude
  )
    return unavailable(context,
      "the entry needs a still free-handed half kneel bearing on the requested knee and both feet on the default ground plane",
    );

  const yaw: number = entry.posture.yaw;
  const ankleOffset: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    humanFrameTurn(yaw),
    body.rest[AutoMovieCoreBoneIndex[`${front}Foot`]]!,
  );
  const ankle: IAutoMovieVector3 = entry.feet[front].ankle;
  const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: ankle.x - ankleOffset.x, y: 0, z: ankle.z - ankleOffset.z },
    yaw,
  );
  const pose: IAutoMoviePose = display(standing);
  const bones: IAutoMovieResolvedBones = body.poseResolution
    .prepareBones(["leftFoot", "rightFoot"])
    .map(pose);
  const reference: IAutoMovieMotionHumanActionContext = preserveHumanSettlement(
    context,
    {
      ...context,
      entry: {
        ...entry,
        base: { kind: "standing" },
        posture: standing,
        pose,
        feet: { left: foot("left"), right: foot("right") },
        supports: feet,
      },
    },
  );
  const measured = planKneel(
    preserveHumanSettlement(reference, {
      ...reference,
      params: { kind: "one", knee: lead, hold, rise: false },
    }),
    "free",
  );
  if (!measured.success) return { ...measured, value: null };
  const placed: ReturnType<typeof placeHumanActionResult> = placeHumanActionResult(
    measured,
    reference,
  );
  if (!placed.success) return { ...placed, value: null };
  const plan: IHumanPlan = placed.value;
  return {
    ...placed,
    value: { ...prepareHumanPlan(plan), end: plan.end, interrupts: {} },
  };

  function foot(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanEntryState.IFoot {
    const bone: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!;
    return {
      ...entry.feet[side],
      ankle: bone.worldPosition,
      rotation: bone.worldRotation,
    };
  }
}
