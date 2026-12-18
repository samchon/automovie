import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../../action-preparation/prepareHumanPart";
import { defaultsNumber } from "../../../defaults/defaultsNumber";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { joinHumanParts } from "../../../part-composition/joinHumanParts";
import { withContactWarnings } from "../../../partner-contact/withContactWarnings";
import { readHumanLimits } from "../../../reach-range/readHumanLimits";
import { measureFrameTargetDistance } from "../../../reference-frames/measureFrameTargetDistance";
import { settleHumanQuantity } from "../../../seeded-variation/settleHumanQuantity";
import { prepareHumanTrunkHeldPlants } from "../../../trunk-authoring/prepareHumanTrunkHeldPlants";
import { prepareHumanTrunkInfluence } from "../../../trunk-authoring/prepareHumanTrunkInfluence";
import { prepareHumanTrunkStatedLean } from "../../../trunk-authoring/prepareHumanTrunkStatedLean";
import type { IHumanTrunkPoseSpinal } from "../../../trunk-pose/IHumanTrunkPoseSpinal";
import { prepareTrunkWithinReach } from "./prepareTrunkWithinReach";

/**
 * Lean by an angle or by the least amount that keeps goals within reach.
 *
 * Spine-chain pitch distribution with per-joint weights and joint limits
 * follows `guillaumeblanc/ozz-animation` commit
 * `744eb9d99f606eda849acb0b1204f7a3dc20bca1`
 * (`src/animation/runtime/ik_aim_job.cc`, `IKAimJob`;
 * `samples/look_at/sample_look_at.cc`). Default forward sharing follows the
 * lumbopelvic rhythm of Esola et al. (1996).
 *
 * @returns The fitted lean, or a parameter finding on `toward` or `angle`
 *   when only one of the two is given (fix: give both, or neither with goals
 *   in `within`), or when neither is given with no goals (fix: give a
 *   direction and an angle, or the goals); on `angle` when it is not positive
 *   (fix: give a positive angle and point `toward` where the lean goes), or
 *   when the share's joints cannot take it from the posture at the window's
 *   opening, with `feasible` the largest angle they take along that direction
 *   (fix: lean less, or use `share: "hips"`); with `share: "ankles"`, when
 *   the planted ankles' dorsiflexion (forward) or plantar flexion (backward)
 *   room from that posture is less than the tilt along the facing, with
 *   `feasible` that room (fix: lean less, or share the lean with the hips).
 * A back or chest goal places the upper back or sternum.
 */
export function prepareTrunkLean<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.ILean<Instant>,
  pullPartner?: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const timed: ReturnType<typeof prepareHumanTrunkInfluence> =
    prepareHumanTrunkInfluence(context, props);
  if (!timed.success) return timed;
  const { influence }: typeof timed.value = timed.value;
  const quantity = typeof props.angle === "object" && !("newtons" in props.angle)
    ? settleHumanQuantity(context, "angle", props.angle)
    : undefined;
  if (quantity?.success === false) return withContactWarnings(quantity, timed);
  const variations = [...timed.value.variations, ...(quantity?.value.uses ?? [])];
  const shift = typeof props.shift === "object"
    ? measureFrameTargetDistance(context, "shift", props.shift)
    : undefined;
  if (shift?.success === false) return withContactWarnings(shift, timed);
  const filmTime: number = context.offset + influence.start;
  // A lean against a steady force takes the angle whose tangent is the
  // force's share on this body over the body's weight.
  const angle: number | undefined =
    props.angle === undefined || typeof props.angle === "number"
      ? props.angle
      : !("newtons" in props.angle) ? quantity?.value.value : (Math.atan2(
          props.angle.newtons * props.angle.share,
          context.body.massModel.mass * AutoMovieCoreGravity.STANDARD,
        ) *
          180) /
        Math.PI;
  // A direction with a shift alone travels the hips with the trunk upright.
  const travel: boolean =
    props.toward !== undefined &&
    angle === undefined &&
    props.shift !== undefined;
  if (!travel && (props.toward === undefined) !== (angle === undefined))
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      axis: props.toward === undefined ? "toward" : "angle",
      value: props.toward ?? angle,
      reason: "a stated lean needs both a direction and an angle",
      fix: "give toward and angle together, or neither with goals in within",
    }, filmTime), timed);
  const goals: readonly IAutoMovieMotionHumanEffectorGoal[] =
    props.within ?? [];
  if (props.toward === undefined && goals.length === 0)
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      axis: "toward",
      value: props.toward,
      reason: "the lean names no direction, no angle and no goal",
      fix: "give toward and angle, or the goals the lean keeps within reach",
    }, filmTime), timed);
  if (angle !== undefined && angle <= 0)
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      axis: "angle",
      value: angle,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "degrees",
        open: "minimum",
      },
      reason: `a lean of ${angle} degrees is not positive`,
      fix: "give a positive angle and point toward where the lean goes",
    }, filmTime), timed);
  const share: IAutoMovieMotionHumanTrunk.Share = props.share ?? "rhythm";
  // The spine's shares are read only when the spine takes part of the lean.
  const spine: readonly IAutoMovieMotionHumanDefault.INumbered[] =
    props.toward === undefined ||
    angle === undefined ||
    share === "hips" ||
    share === "ankles"
      ? []
      : [
          defaultsNumber(context, {
            key: "trunk.share.lumbar",
          }),
          defaultsNumber(context, {
            key: "trunk.share.thoracic",
          }),
          defaultsNumber(context, {
            key: "trunk.share.cervical",
          }),
        ];
  const weights: IHumanTrunkPoseSpinal = {
    lumbar: spine[0]?.value ?? 0,
    thoracic: spine[1]?.value ?? 0,
    cervical: spine[2]?.value ?? 0,
  };
  const leans: readonly IAutoMovieMotionHumanTrunk.IWithinLean[] = goals.map(
    (
      goal: IAutoMovieMotionHumanEffectorGoal,
    ): IAutoMovieMotionHumanTrunk.IWithinLean => ({
      goal,
      start: influence.start,
      time: influence.start + influence.rise,
      holdEnd: influence.end - influence.fall,
      end: influence.end,
    }),
  );
  const limits: IAutoMovieMotionHumanLimits["joints"] =
    readHumanLimits(context).joints;
  const stated: ReturnType<typeof prepareHumanTrunkStatedLean> =
    props.toward === undefined || (angle === undefined && !travel)
      ? { success: true, value: [] }
      : prepareHumanTrunkStatedLean(context, {
          toward: props.toward,
          angle: angle ?? 0,
          share,
          shift: typeof props.shift === "number" ? props.shift : shift?.value ?? 0,
          weights,
          influence,
          ankle:
            share === "ankles"
              ? {
                  left: limits.leftFoot?.flexion,
                  right: limits.rightFoot?.flexion,
                }
              : { left: undefined, right: undefined },
        }, props.phases.end, pullPartner);
  if (!stated.success) return withContactWarnings(stated, timed);
  const tracks: readonly IAutoMovieMotionHumanPreparedTrack[] = stated.value;
  // The lean lowers the root onto the planted legs it writes, which keep their
  // feet on the entered ground.
  const legs: readonly AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side: AutoMovieHumanSide): boolean =>
      tracks.some(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type === "limb" && track.limb === `${side}Leg`,
      ),
  );
  const reachable: ReturnType<typeof prepareTrunkWithinReach> = prepareTrunkWithinReach(
    context,
    { leans },
  );
  if (!reachable.success) return withContactWarnings(reachable, timed, stated);
  const value: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    prepareHumanPart({
      tracks,
      contacts: prepareHumanTrunkHeldPlants(context, {
        legs,
        influence,
        end: props.phases.end,
        rolls: false,
      }),
      defaults: spine.map(
        (read: IAutoMovieMotionHumanDefault.INumbered) => read.use,
      ),
      variations,
    }),
    reachable.value,
  ]);
  return withContactWarnings(
    { success: true, value },
    timed,
    stated,
    reachable,
  );
}
