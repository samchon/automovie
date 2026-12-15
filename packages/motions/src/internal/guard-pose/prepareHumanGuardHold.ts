import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { prepareHumanGoalLimb } from "../action-preparation/prepareHumanGoalLimb";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { preparePosedHumanGuard } from "../body-kinematics/preparePosedHumanGuard";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { describeUnseededLimb } from "../limb-chain-placement/describeUnseededLimb";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";
import type { IHumanShownGoalKey } from "../prepared-tracks/IHumanShownGoalKey";
import {
  prepareHumanStopScalarCurve,
} from "../prepared-tracks/prepareHumanStopScalarCurve";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import type { IHumanGuardKey } from "./IHumanGuardKey";
import { readHumanGuardFitTimes } from "./readHumanGuardFitTimes";
import { readHumanGuardStance } from "./readHumanGuardStance";

/** Keep the hands at their authored guard targets through the window. */
export function prepareHumanGuardHold<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGuard.IHold<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const ready: number =
    props.ready === undefined ? start : props.phases.time(props.ready);
  if (end <= start)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "to",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `the guard ends at ${end} s, not after it starts at ${start} s`,
      fix: "end the guard at an instant after the one it starts at",
    }], start);
  const instant: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "ready",
    ready,
    {
      kind: "range",
      minimum: start,
      maximum: end,
      unit: "s",
    },
  );
  if (!instant.success) return humanValidationFailure(context, instant.errors, start);
  const sides: readonly AutoMovieHumanSide[] = props.sides ?? ["left", "right"];
  if (sides.length === 0)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "sides",
      value: sides,
      reason: "the guard holds no arm",
      fix: "name at least one arm, or hold both by leaving sides out",
    }], start);
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const read: ReturnType<typeof prepareHumanBeneathObservation> =
    beneath.length === 0
      ? (): ReturnType<typeof read> => ({
          success: true,
          value: context.entry.posture,
        })
      : prepareHumanBeneathObservation(context, props.phases.end);
  const guard: ReturnType<typeof preparePosedHumanGuard> = preparePosedHumanGuard(
    context.body,
    props.lead ?? readHumanGuardStance(context).lead,
    props.style,
  );
  const resolve: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    AutoMovieMotionHumanPose.prepareResolve(context, context.entry.pose);
  const keys: IHumanGuardKey[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  const errors: IAutoMovieMotionError[] = [];
  // The weight curve already brings the displayed arm into the guard.
  // Only the head-relative destination needs fitting, from ready onward.
  for (const time of readHumanGuardFitTimes(beneath, ready, end)) {
    // The closing key still belongs to the outgoing head and trunk tracks.
    // Reading the next posture here draws the guard towards the next action.
    const sample: ReturnType<typeof read> = read(humanOutgoingTrackSecond(time, end));
    warnings.push(...(sample.warnings ?? []));
    if (!sample.success) {
      errors.push(...sample.errors);
      continue;
    }
    const posture: IAutoMovieMotionHumanPosture = {
      ...sample.value,
      limbs: {},
    };
    const pose: IAutoMoviePose = resolve(posture);
    keys.push({
      type: time === ready || time === end ? "stop" : "pass",
      time,
      posture,
      pose,
      goals: guard(pose),
    });
  }
  if (errors.length !== 0) return { success: false, value: null, errors, warnings };
  const weight: IAutoMovieMotionHumanPreparedCurve | undefined = ready === start
    ? undefined
    : prepareHumanStopScalarCurve(
        { type: "stop", time: start, value: 0 },
        { type: "stop", time: ready, value: 1 },
      );
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  for (const side of sides) {
    const limb: "leftArm" | "rightArm" = side === "left"
      ? "leftArm"
      : "rightArm";
    const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
      context.body,
      limb,
      "key",
    );
    const shown: IHumanShownGoalKey[] = [];
    const { lower, effector } = context.body.chains[limb]!.chain;
    let arm: ReturnType<typeof preparePoseBones> | undefined;
    for (const [index, key] of keys.entries()) {
      const goal: IAutoMovieHumanLimbGoal = key.goals[limb];
      function place(candidate: IAutoMovieHumanLimbGoal): ReturnType<typeof fit> {
        context.work?.({
          kind: "fit",
          operation: "fitHumanLimb",
          command: "AutoMovieMotionHumanGuard.hold",
        });
        return fit(key.pose, candidate, [], undefined, undefined, context.offset + key.time);
      }
      let fitted: ReturnType<typeof fit> = place(goal);
      if (fitted.success && fitted.value.seed === null && fitted.value.unseeded === "alternative") {
        // A guard covers a region. Keep the elbow and wrist of the
        // range-limited pose together, then refit on the original trunk.
        // Only the guard permits a displaced wrist. Exact reaches still
        // have to replay at their own targets.
        arm ??= preparePoseBones(context.body, [lower, effector]);
        const reached: IAutoMovieResolvedBones = arm(fitted.value.pose);
        const wrist: number = AutoMovieCoreBoneIndex[effector];
        const radius: number = context.body.measure.forearmRadius;
        // Leave room for endpoint refinement inside the guard boundary.
        const inside: number = Math.max(0, radius - AutoMovieCoreFilmTolerance.REFINEMENT);
        const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
          reached[wrist]!.worldPosition,
          goal.point,
        );
        const distance: number = AutoMovieCoreVector3.length(delta);
        const recovered: IAutoMovieHumanLimbGoal = {
          point: distance <= inside
            ? reached[wrist]!.worldPosition
            : AutoMovieCoreVector3.addScaled(goal.point, delta, inside / distance),
          bend: reached[AutoMovieCoreBoneIndex[lower]]!.worldPosition,
          elbow: "placed",
        };
        const other: IAutoMovieVector3 = key.goals[side === "left" ? "rightArm" : "leftArm"].point;
        const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(goal.point, other);
        const outside: IAutoMovieVector3 = AutoMovieCoreVector3.normalize({ ...across, y: 0 });
        const ahead: IAutoMovieVector3 = side === "left"
          ? { x: -outside.z, y: 0, z: outside.x }
          : { x: outside.z, y: 0, z: -outside.x };
        const boundaries: IAutoMovieVector3[] = [{ x: 0, y: -1, z: 0 }, outside, ahead];
        for (const candidate of [recovered, ...boundaries.map(
          (direction: IAutoMovieVector3): IAutoMovieHumanLimbGoal => ({
            ...goal, point: AutoMovieCoreVector3.addScaled(goal.point, direction, inside),
          }),
        )]) {
          const trial: ReturnType<typeof fit> = place(candidate);
          if (trial.success && trial.value.seed !== null && !trial.value.seed.unreached &&
              !trial.value.seed.vanished && (trial.value.value?.overshoot ?? 0) <= 0 &&
              AutoMovieCoreVector3.distance(arm(trial.value.pose)[wrist]!.worldPosition, goal.point) <= radius) {
            fitted = trial;
            break;
          }
        }
      }
      function locate(error: IAutoMovieMotionError): IAutoMovieMotionError {
        const axis: string = `keys[${index}].${error.axis}`;
        const performer: string = error.performer || context.subject;
        return {
          ...error,
          axis,
          path: axis,
          performer,
          location: { ...error.location, subject: performer },
        };
      }
      warnings.push(...(fitted.warnings?.map(locate) ?? []));
      if (!fitted.success)
        return { ...fitted, warnings, errors: fitted.errors.map(locate) };
      if (fitted.value.seed === null)
        return withContactWarnings(humanValidationFailure(context, [{
          kind: "reach",
          axis: `keys[${index}].goal`,
          value: key.goals[limb].point,
          reason: describeUnseededLimb(limb, fitted.value.unseeded),
          fix: "move the goal within the limb's reach, off its root",
        }], key.time, key.goals[limb].point), { warnings });
      shown.push({
        type: key.type,
        time: key.time,
        posture: key.posture,
        pose: fitted.value.pose,
      });
    }
    const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanGoalLimb(
      context,
      limb,
      beneath.length === 0 ? undefined : context.body.surfaces.regions.face.bone,
      shown,
      start,
      end,
    );
    tracks.push(weight === undefined ? track : { ...track, weight });
  }
  return withContactWarnings(
    { success: true, value: prepareHumanPart({ tracks }) },
    { warnings },
  );
}
