import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanOperand,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { entersOneFooted } from "../composition/entersOneFooted";
import { measureFlightFall } from "../flight/measureFlightFall";
import { readHumanSide } from "../composition/readHumanSide";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";
import { timeHumanClimb } from "./timeHumanClimb";
import { timeHumanDrive } from "./timeHumanDrive";
import { timeHumanGaze } from "./timeHumanGaze";
import { timeHumanLocomotion } from "./timeHumanLocomotion";
import { timeHumanPoint } from "./timeHumanPoint";
import { timeHumanReach } from "./timeHumanReach";
import { timeHumanRise } from "./timeHumanRise";
import { timeHumanRoute } from "./timeHumanRoute";
import { timeHumanScoot } from "./timeHumanScoot";
import { timeHumanStairs } from "./timeHumanStairs";
import { timeHumanStances } from "./timeHumanStances";
import { timeHumanStepOver } from "./timeHumanStepOver";
import { timeHumanStrokes } from "./timeHumanStrokes";
import { timeHumanSwim } from "./timeHumanSwim";
import { timeHumanSwing } from "./timeHumanSwing";
import { timeHumanTrace } from "./timeHumanTrace";

/**
 * Time an operation from the entered body, before its action has a clock.
 *
 * Each law reads what the operation states and the entry, never the instants'
 * seconds, since those instants are what it helps to place.
 */
export function timeHumanOperation(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  operation: IAutoMovieMotionHumanOperand,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const props: string = `${axis}.props`;
  switch (operation.type) {
    case "sided": {
      const side: ReturnType<typeof readHumanSide> = readHumanSide(
        context,
        operation.by,
        `${axis}.by`,
      );
      return side.success
        ? withContactWarnings(
            timeHumanOperation(
              context,
              `${axis}.${side.value}`,
              operation[side.value],
            ),
            side,
          )
        : side;
    }
    case "freeHand":
      return context.entry.holds[operation.side] === undefined
        ? timeHumanOperation(context, `${axis}.operation`, operation.operation)
        : nothing();
    case "holdsProp":
      return chosen(
        context.entry.holds[operation.side] === operation.prop,
        operation,
      );
    case "oneFooted":
      return chosen(entersOneFooted(context), operation);
    case "reachArm":
      return timeHumanReach(context, axis, [
        {
          limb: operation.props.side === "left" ? "leftArm" : "rightArm",
          axis: props,
          props: operation.props,
        },
      ]);
    case "reachBoth":
      return timeHumanReach(context, axis, [
        { limb: "leftArm", axis: `${props}.left`, props: operation.props.left },
        { limb: "rightArm", axis: `${props}.right`, props: operation.props.right },
      ]);
    case "reachLeg":
      return timeHumanReach(context, axis, [
        {
          limb: operation.props.side === "left" ? "leftLeg" : "rightLeg",
          axis: props,
          props: operation.props,
        },
      ]);
    case "reachFace": {
      const { side, prop, region, start, end }: typeof operation.props =
        operation.props;
      const effector: IAutoMovieMotionHumanEffector =
        prop === undefined
          ? { type: "hand", side }
          : { type: "held", prop };
      return timeHumanReach(context, axis, [
        {
          limb: side === "left" ? "leftArm" : "rightArm",
          axis: props,
          props: {
            side,
            stages: [
              {
                type: "goal",
                goal: { effector, target: { type: "site", site: region } },
                start,
                ...(end === undefined ? {} : { end }),
              },
            ],
          },
        },
      ]);
    }
    case "reachPoint":
      return timeHumanPoint(context, props, operation.props);
    case "of":
      return timeHumanStrokes(context, operation.props);
    case "traceAlong":
      return timeHumanTrace(context, props, operation.props);
    case "gripDrive":
      return timeHumanDrive(context, props, operation.props);
    case "lookAt":
      return timeHumanGaze(context, operation.props);
    case "standUp":
      return timeHumanRise(context);
    case "scoot":
      return timeHumanScoot(context, operation.props.by);
    case "stanceSupport":
      return timeHumanStances(context, operation.props);
    case "travel":
      return timeHumanRoute(context, operation.props);
    case "stepLocomote":
      return timeHumanLocomotion(context, operation.props);
    case "stepOver":
      return timeHumanStepOver(context, operation.props);
    case "stepClimb":
      return timeHumanStairs(context, operation.props);
    case "climb":
      return timeHumanClimb(context, operation.props);
    case "swing":
      return timeHumanSwing(context, operation.props);
    case "swim":
      return timeHumanSwim(context, operation.props);
    case "flightFall":
      return measureFlightFall(context, operation.props, props);
    default:
      return refuseHumanMotion({
        kind: "parameter",
        performer: context.subject,
        axis,
        value: operation.type,
        reason: `the compiler has no law that times "${operation.type}" yet`,
        fix: "give the phase seconds, or a movement the performer is timed for",
      }, context.offset);
  }

  /** Time the operation the entry selects, or nothing where none is stated. */
  function chosen(
    applies: boolean,
    {
      then,
      otherwise,
    }: {
      readonly then: IAutoMovieMotionHumanOperand;
      readonly otherwise?: IAutoMovieMotionHumanOperand;
    },
  ): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
    if (applies) return timeHumanOperation(context, `${axis}.then`, then);
    return otherwise === undefined
      ? nothing()
      : timeHumanOperation(context, `${axis}.otherwise`, otherwise);
  }
}

/** An operation the entry leaves out takes no time. */
function nothing(): IAutoMovieResult.ISuccess<
  IHumanOperationTiming,
  IAutoMovieMotionError
> {
  return { success: true, value: { seconds: 0, events: [], uses: [] } };
}
