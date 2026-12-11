import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
} from "@automovie/interface";

import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { prepareHumanGoalLimb } from "../action-preparation/prepareHumanGoalLimb";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { prepareHumanGuard } from "../body-kinematics/prepareHumanGuard";
import type { IHumanShownGoalKey } from "../prepared-tracks/IHumanShownGoalKey";
import {
  prepareHumanStopScalarCurve,
} from "../prepared-tracks/prepareHumanStopScalarCurve";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IHumanGuardKey } from "./IHumanGuardKey";
import { readHumanGuardFitTimes } from "./readHumanGuardFitTimes";
import { readHumanGuardStance } from "./readHumanGuardStance";
import { createHumanMotionAbort, isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Keep the hands at their authored guard targets through the window. */
export function prepareHumanGuardHold<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGuard.IHold<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const ready: number =
    props.ready === undefined ? start : props.phases.time(props.ready);
  if (end <= start)
    throw createHumanMotionAbort({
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
    });
  HumanMotionBound.within("ready", ready, start, end, "s");
  const sides: readonly AutoMovieHumanSide[] = props.sides ?? ["left", "right"];
  if (sides.length === 0)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "sides",
      value: sides,
      reason: "the guard holds no arm",
      fix: "name at least one arm, or hold both by leaving sides out",
    });
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const read: (time: number) => IAutoMovieMotionHumanPosture =
    beneath.length === 0
      ? (): IAutoMovieMotionHumanPosture => context.entry.posture
      : prepareHumanBeneath(context, props.phases.end);
  const guard: ReturnType<typeof prepareHumanGuard> = prepareHumanGuard(
    context.body,
    props.lead ?? readHumanGuardStance(context).lead,
    props.style,
  );
  const resolve: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    AutoMovieMotionHumanPose.prepareResolve(context, context.entry.pose);
  const keys: readonly IHumanGuardKey[] = readHumanGuardFitTimes(beneath, start, end).map(
    (time: number): IHumanGuardKey => {
      const posture: IAutoMovieMotionHumanPosture = {
        ...read(time),
        limbs: {},
      };
      return {
        type: time === start || time === end ? "stop" : "pass",
        time,
        posture,
        pose: resolve(posture),
        goals: guard(posture),
      };
    },
  );
  const weight: IAutoMovieMotionHumanPreparedCurve | undefined = ready === start
    ? undefined
    : prepareHumanStopScalarCurve(
        { type: "stop", time: start, value: 0 },
        { type: "stop", time: ready, value: 1 },
      );
  return prepareHumanPart({
    tracks: sides.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedTrack => {
        const limb: "leftArm" | "rightArm" = `${side}Arm`;
        const fit: ReturnType<typeof prepareFitHumanLimb> =
          prepareFitHumanLimb(context.body, limb);
        const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanGoalLimb(
          context,
          limb,
          beneath.length === 0
            ? undefined
            : context.body.surfaces.regions.face.bone,
          keys.map(
              (key: IHumanGuardKey, index: number): IHumanShownGoalKey => {
                context.work?.({
                  kind: "fit",
                  operation: "fitHumanLimb",
                  command: "AutoMovieMotionHumanGuard.hold",
                });
                try {
                  const fitted: IAutoMovieSeededChainFit = fit(
                    key.pose,
                    key.goals[limb],
                    [],
                  );
                  if (fitted.seed === null)
                    throw createHumanMotionAbort({
                      kind: "reach",
                      axis: "goal",
                      value: key.goals[limb].point,
                      reason: `the ${limb} took no swivel at its guard key`,
                      fix: "move the goal within the limb's reach, off its root",
                    });
                  return {
                    type: key.type,
                    time: key.time,
                    posture: key.posture,
                    pose: fitted.pose,
                  };
                } catch (error: unknown) {
                  if (!(isHumanMotionAbort(error))) throw error;
                  throw createHumanMotionAbort({
                    kind: error.kind,
                    axis: `keys[${index}].${error.axis}`,
                    value: error.value,
                    feasible: error.feasible,
                    reason: error.reason,
                    fix: error.fix,
                  });
                }
              },
          ),
          start,
          end,
        );
        return weight === undefined ? track : { ...track, weight };
      },
    ),
  });
}
