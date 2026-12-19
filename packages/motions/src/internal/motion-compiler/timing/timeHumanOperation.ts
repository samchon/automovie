import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanOperand,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { entersOneFooted } from "../composition/entersOneFooted";
import { readHumanSide } from "../composition/readHumanSide";
import { bindWalkRoute } from "../../step/bindWalkRoute";
import { measureFlightBounce } from "../flight/bounce/measureFlightBounce";
import { measureFlight } from "../flight/measureFlight";
import { measureFlightFall } from "../flight/measureFlightFall";
import { measureFlightTakeoffRelease } from "../flight/measureFlightTakeoffRelease";
import { timeFlightLeap } from "../flight/leap/timeFlightLeap";
import { timeFlightTether } from "../flight/tether/timeFlightTether";
import type { IHumanOperationScope } from "./IHumanOperationScope";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";
import { timeAnswerForce } from "./timeAnswerForce";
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
import { timeHumanPressSites } from "./timePressSites";
import { timeHumanThread } from "./timeHumanThread";
import { timeHumanTrace } from "./timeHumanTrace";

/**
 * Time an operation from the entered body, before its action has a clock.
 *
 * Each law reads what the operation states and the entry, never the instants'
 * seconds, since those instants are what it helps to place. A flight layered
 * over a takeoff leaves with the release of the push timed before it.
 */
export function timeHumanOperation(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  operation: IAutoMovieMotionHumanOperand,
  scope?: IHumanOperationScope,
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
              scope,
            ),
            side,
          )
        : side;
    }
    case "freeHand":
      return context.entry.holds[operation.side] === undefined
        ? timeHumanOperation(context, `${axis}.operation`, operation.operation, scope)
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
    case "reachThread":
      return timeHumanThread(context, operation.props);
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
    case "walkSchedule": {
      const walked = bindWalkRoute(operation.props)(context);
      if (!walked.success) return { ...walked, value: null };
      const { phases, base } = walked.value;
      return { ...walked, value: { seconds: phases.end, events: base.events, uses: base.variations ?? [] } };
    }
    case "flightBounce": {
      const measured = measureFlightBounce(context.body.massModel.mass, operation.props);
      if (!measured.success) return measured;
      return { ...measured, value: { seconds: measured.value.duration, events: [], uses: [] } };
    }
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
    case "pressSites":
      return timeHumanPressSites(context, axis, operation.props);
    case "flightFall":
      return measureFlightFall(context, operation.props, props);
    case "flightLeap":
      return timeFlightLeap(context, operation.props);
    case "flightTether":
      return timeFlightTether(context, operation.props);
    case "answerForce":
      return timeAnswerForce(context, operation.props, axis);
    case "flight": {
      const takeoff: IAutoMovieMotionHumanFlight.ITakeoff<string> | undefined =
        scope?.takeoff(operation);
      if (takeoff === undefined)
        return measureFlight(context, operation.props, undefined, props);
      const start: number | undefined = scope!.opened(takeoff.start);
      const time: number | undefined = scope!.opened(takeoff.time);
      const lowest: number | undefined =
        takeoff.lowest === undefined ? undefined : scope!.opened(takeoff.lowest);
      if (start === undefined || time === undefined ||
        (takeoff.lowest !== undefined && lowest === undefined))
        return refuseHumanMotion({
          kind: "parameter",
          performer: context.subject,
          axis: `${axis}.takeoff`,
          value: takeoff.time,
          reason: "the flight leaves with its takeoff's release, so the push must open before the flight's phase is timed",
          fix: "place the takeoff's instants in phases before the flight's",
        }, context.offset);
      const release: ReturnType<typeof measureFlightTakeoffRelease> =
        measureFlightTakeoffRelease(
          context,
          takeoff,
          { start, time, ...(lowest === undefined ? {} : { lowest }) },
          `${axis}.takeoff`,
        );
      if (!release.success) return release;
      return withContactWarnings(
        measureFlight(context, operation.props, release.value, props),
        release,
      );
    }
    case "add":
    case "aim":
    case "balanceKeep":
    case "balanceLeanInto":
    case "bearPerson":
    case "bearingBear":
    case "bearingCompress":
    case "board":
    case "brace":
    case "coast":
    case "contact":
    case "crawl":
    case "crawlDown":
    case "cue":
    case "custodyBend":
    case "custodyCarry":
    case "custodyCradle":
    case "custodyGive":
    case "custodyJuggle":
    case "custodyLaunch":
    case "custodyLoose":
    case "custodyMove":
    case "custodyPlace":
    case "custodyPush":
    case "custodyReceive":
    case "custodyRegrip":
    case "custodyShare":
    case "custodyStrike":
    case "custodyTool":
    case "custodyTransfer":
    case "defaults":
    case "drawAcross":
    case "drive":
    case "exertForce":
    case "flightImpact":
    case "flightLand":
    case "flightTakeoff":
    case "fly":
    case "follow":
    case "footBounce":
    case "footPlant":
    case "footSlide":
    case "footwork":
    case "glide":
    case "gripDriveTool":
    case "gripOn":
    case "handBack":
    case "handClose":
    case "handDriveHeld":
    case "handFasten":
    case "handSeparatingZip":
    case "handSequence":
    case "handShape":
    case "hang":
    case "immersed":
    case "intercept":
    case "jointLimits":
    case "keepClear":
    case "kneel":
    case "lieDown":
    case "lieOn":
    case "lookTilt":
    case "lower":
    case "meetingLink":
    case "meetingPose":
    case "moveHeld":
    case "nestle":
    case "offerLimb":
    case "poseKeys":
    case "reachOpenPalmReturn":
    case "reachOverHead":
    case "reachStrike":
    case "ride":
    case "roll":
    case "seatCycle":
    case "seatKeys":
    case "settle":
    case "stand":
    case "standingEntry":
    case "stayBetween":
    case "stepLunge":
    case "stepShuffle":
    case "strike":
    case "support":
    case "together":
    case "traceSwipe":
    case "trunkCrouch":
    case "trunkHead":
    case "trunkLean":
    case "trunkTurn":
    case "tumble":
    case "warpEffector":
    case "warpRoot":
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
    if (applies) return timeHumanOperation(context, `${axis}.then`, then, scope);
    return otherwise === undefined
      ? nothing()
      : timeHumanOperation(context, `${axis}.otherwise`, otherwise, scope);
  }
}

/** An operation the entry leaves out takes no time. */
function nothing(): IAutoMovieResult.ISuccess<
  IHumanOperationTiming,
  IAutoMovieMotionError
> {
  return { success: true, value: { seconds: 0, events: [], uses: [] } };
}
