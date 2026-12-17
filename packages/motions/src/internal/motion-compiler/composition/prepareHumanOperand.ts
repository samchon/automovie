import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { admitHumanEntryHeld } from "../../action-entry/admitHumanEntryHeld";
import { prepareBaseClimb } from "../../action-preparation/prepareBaseClimb";
import { prepareBaseHangingSwing } from "../../action-preparation/prepareBaseHangingSwing";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareHumanReachThread } from "../../action-preparation/prepareHumanReachThread";
import { prepareHumanReachOverHead } from "../../apparel/overhead/prepareHumanReachOverHead";
import { prepareHumanOpenPalmReturn } from "../../arm-targeting/prepareHumanOpenPalmReturn";
import { prepareHumanBalanceKeep } from "../../balance-authoring/prepareHumanBalanceKeep";
import { baseBrace } from "../../base/baseBrace";
import { baseFly } from "../../base/baseFly";
import { baseFootwork } from "../../base/baseFootwork";
import { baseGlide } from "../../base/baseGlide";
import { baseHang } from "../../base/baseHang";
import { baseKneel } from "../../base/baseKneel";
import { baseLieDown } from "../../base/baseLieDown";
import { baseLieOn } from "../../base/baseLieOn";
import { baseRide } from "../../base/baseRide";
import { baseRoll } from "../../base/baseRoll";
import { baseScoot } from "../../base/baseScoot";
import { baseStand } from "../../base/baseStand";
import { baseStandUp } from "../../base/baseStandUp";
import { baseSupport } from "../../base/baseSupport";
import { baseTravel } from "../../base/baseTravel";
import { bearingBear } from "../../bearing/bearingBear";
import { bearingCompress } from "../../bearing/bearingCompress";
import { ballistic } from "../../custody/ballistic";
import { custodyGive } from "../../custody/custodyGive";
import { custodyLaunch } from "../../custody/custodyLaunch";
import { custodyLoose } from "../../custody/custodyLoose";
import { custodyMove } from "../../custody/custodyMove";
import { custodyPlace } from "../../custody/custodyPlace";
import { custodyReceive } from "../../custody/custodyReceive";
import { custodyRegrip } from "../../custody/custodyRegrip";
import { custodyStrike } from "../../custody/custodyStrike";
import { prepareCustodyCarry } from "../../custody/prepareCustodyCarry";
import { prepareHumanSeparatingZip } from "../../fastening/prepareHumanSeparatingZip";
import { prepareBaseCrawlDescent } from "../../floor-support/crawl/prepareBaseCrawlDescent";
import { footBounce } from "../../foot/footBounce";
import { footPlant } from "../../foot/footPlant";
import { footSlide } from "../../foot/footSlide";
import { prepareHumanLookAt } from "../../gaze/prepareHumanLookAt";
import { prepareHumanLookTilt } from "../../gaze/prepareHumanLookTilt";
import { prepareHumanHandSequence } from "../../gesture-vocabulary/phrases/prepareHumanHandSequence";
import { gripDriveTool } from "../../grip/gripDriveTool";
import { gripHandBack } from "../../grip/gripHandBack";
import { gripOn } from "../../grip/gripOn";
import { prepareGripDrive } from "../../grip/prepareGripDrive";
import { handDriveHeld } from "../../hand/handDriveHeld";
import { handShape } from "../../hand/handShape";
import { prepareAuthoredHumanHeadPlacement } from "../../head-placement/prepareAuthoredHumanHeadPlacement";
import { prepareHumanReachFace } from "../../held-prop/prepareHumanReachFace";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanMeetingLinkPart } from "../../linked-meeting/readHumanMeetingLinkPart";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { poseAdd } from "../../pose/poseAdd";
import { poseKeysResult } from "../../pose/poseKeysResult";
import { prepare as prepareStepOver } from "../../prepared-tracks/prepare-step-over/prepare";
import { prepareCustodyJuggle } from "../../prepared-tracks/prepareCustodyJuggle";
import { prepareCustodyPush } from "../../prepared-tracks/prepareCustodyPush";
import { prepareCustodyShareResult } from "../../prepared-tracks/prepareCustodyShareResult";
import { prepareHumanHandFasten } from "../../prepared-tracks/prepareHumanHandFasten";
import { prepareStepBoard } from "../../prepared-tracks/prepareStepBoard";
import { prepareCustodyCradle } from "../../prop-custody/prepareCustodyCradle";
import { reachArm } from "../../reach/reachArm";
import { reachBoth } from "../../reach/reachBoth";
import { reachLeg } from "../../reach/reachLeg";
import { reachPoint } from "../../reach/reachPoint";
import { reachPrepareArm } from "../../reach/reachPrepareArm";
import { reachStrike } from "../../reach/reachStrike";
import { prepareHumanRepeatedStroke } from "../../repeat-placement/prepareHumanRepeatedStroke";
import { prepareStairClimb } from "../../stair-contact/prepareStairClimb";
import { stepLocomote } from "../../step/stepLocomote";
import { stepShuffleResult } from "../../step/stepShuffleResult";
import { prepareBaseSwim } from "../../surface-swim/prepareBaseSwim";
import { traceAlong } from "../../trace/traceAlong";
import { traceSwipe } from "../../trace/traceSwipe";
import { retainHumanTravelClock } from "../../travel-actions/retainHumanTravelClock";
import { prepareAuthoredHumanTrunkLean } from "../../trunk-authoring/prepareAuthoredHumanTrunkLean";
import { prepareAuthoredHumanTrunkTurn } from "../../trunk-authoring/prepareAuthoredHumanTrunkTurn";
import { prepareAuthoredHumanTrunkCrouch } from "../../trunk-crouch/prepareAuthoredHumanTrunkCrouch";
import { hatchJointLimits } from "../coupled/hatchJointLimits";
import { prepareJointLimits } from "../coupled/prepareJointLimits";
import { prepareKeepClear } from "../coupled/prepareKeepClear";
import { prepareMeetingPose } from "../coupled/prepareMeetingPose";
import { prepareFlightLand } from "../flight/prepareFlightLand";
import { prepareStayBetween } from "../occurrence/prepareStayBetween";
import { prepareOfferLimb } from "../offer/prepareOfferLimb";
import { prepareWarpEffector } from "../path/prepareWarpEffector";
import { prepareWarpRoot } from "../path/prepareWarpRoot";
import { prepareBalanceLeanInto } from "../physics/prepareBalanceLeanInto";
import { prepareAim } from "../reach/prepareAim";
import { humanOperandPath } from "./humanOperandPath";
import { prepareEnteredStandingBase } from "./prepareEnteredStandingBase";
import { prepareHumanClosure } from "./prepareHumanClosure";
import { prepareHumanDriveKeys } from "./prepareHumanDriveKeys";
import { prepareMotionActionPlan } from "./prepareMotionActionPlan";
import { readHumanSide } from "./readHumanSide";

/** Run one reached operation against its bound clock, preserving the source operand address. */
export function prepareHumanOperand<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  operation: IAutoMovieMotionHumanOperand["type"],
  operand: IAutoMovieMotionHumanOperand<Instant> | undefined,
  index: number,
  group?: number,
  supportedBase: boolean = false,
  beneath?: readonly IAutoMovieMotionHumanPreparedPart[],
  path: string = humanOperandPath(index, group),
): IAutoMovieMotionHumanAuthoring.IPartOutcome {
  if (operand === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: path,
      value: index,
      reason: "the binding supplies no operation at this index",
      fix: `supply a ${operation} operand at this index`,
    }, context.offset);
  // Infer the discriminant from the typed operand to narrow it with a single live read.
  const { type } = operand;
  if (type === operation) {
    switch (type) {
      case "sided": {
        // Parts that share a rule read the same entry, so they agree.
        const side: ReturnType<typeof readHumanSide> = readHumanSide(
          context,
          operand.by,
          `${path}.by`,
        );
        if (!side.success) return side;
        return nested(operand[side.value], `${path}.${side.value}`);
      }
      case "freeHand":
        return context.entry.holds[operand.side] === undefined
          ? nested(operand.operation, `${path}.operation`)
          : prepareHumanPart({});
      case "jointLimits":
        return prepareJointLimits(
          context,
          phases,
          hatchJointLimits(operand, { path }),
        );
      case "defaults":
        // The occurrence replaced them before its clock and publishes them.
        return prepareHumanPart({});
      case "stayBetween":
        return prepareStayBetween(context, phases, operand.props, path);
      case "offerLimb":
        return prepareOfferLimb(context, phases, operand.props, path);
      case "meetingPose":
        return prepareMeetingPose(context, phases, operand.props, path);
      case "aim":
        return prepareAim(context, phases, operand.props, path);
      case "keepClear":
        return prepareKeepClear(context, phases, operand.props, path);
      case "warpEffector":
        return prepareWarpEffector(context, phases, operand.props, path);
      case "warpRoot":
        return prepareWarpRoot(context, phases, operand.props, path);
      case "reachLeg":
        return reachLeg(context, { ...operand.props, phases });
      case "balanceLeanInto":
        return prepareBalanceLeanInto(context, phases, operand.props, path);
      case "meetingLink":
        return readHumanMeetingLinkPart(context, { ...operand.props, phases });
      case "reachBoth": {
        const clock: IAutoMovieMotionHumanPhases<Instant> = operand.clock ??
          phases;
        const props: typeof operand.props = operand.props;
        return reachBoth(context, {
          left: { ...props.left, phases: clock },
          right: { ...props.right, phases: clock },
        });
      }
      case "handFasten":
        return prepareHumanHandFasten(context, { ...operand.props, phases });
      case "handSeparatingZip":
        return prepareHumanSeparatingZip(context, { ...operand.props, phases });
      case "custodyRegrip":
        return custodyRegrip(context, { ...operand.props, phases });
      case "custodyJuggle":
        return prepareCustodyJuggle(
          context,
          { ...operand.props, phases },
          ballistic,
        );
      case "gripDriveTool":
        return gripDriveTool(context, { ...operand.props, phases });
      case "trunkLean":
        return prepareAuthoredHumanTrunkLean(context, {
          ...operand.props,
          phases,
        });
      case "footSlide":
        return footSlide(context, { ...operand.props, phases });
      case "custodyPush":
        return prepareCustodyPush(context, { ...operand.props, phases });
      case "footwork":
        return baseFootwork(context, { ...operand.props, phases });
      case "balanceKeep":
        return prepareHumanBalanceKeep(context, operand.props);
      case "bearingBear":
        return bearingBear(context, { ...operand.props, phases });
      case "trunkTurn":
        return prepareAuthoredHumanTrunkTurn(context, {
          ...operand.props,
          phases,
        });
      case "stepOver":
        return prepareStepOver(context, { ...operand.props, phases });
      case "roll":
        return baseRoll(context, { ...operand.props, phases });
      case "ride":
        return baseRide(context, { ...operand.props, phases });
      case "custodyStrike":
        return custodyStrike(context, { ...operand.props, phases });
      case "trunkHead":
        return prepareAuthoredHumanHeadPlacement(context, {
          ...operand.props,
          phases,
        });
      case "footBounce":
        return footBounce(context, { ...operand.props, phases });
      case "reachOpenPalmReturn":
        return prepareHumanOpenPalmReturn(context, {
          ...operand.props,
          phases,
        });
      case "stand":
        return baseStand(context, { ...operand.props, phases });
      case "lieOn":
        return baseLieOn(context, { ...operand.props, phases });
      case "climb":
        return prepareBaseClimb(context, { ...operand.props, phases });
      case "stepClimb":
        return prepareStairClimb(context, { ...operand.props, phases });
      case "board":
        return prepareStepBoard(context, { ...operand.props, phases });
      case "crawlDown":
        return prepareBaseCrawlDescent(context, { ...operand.props, phases });
      case "fly":
        return baseFly(context, { ...operand.props, phases });
      case "custodyCradle":
        return prepareCustodyCradle(context, { ...operand.props, phases });
      case "standUp":
        return baseStandUp(context, { ...operand.props, phases });
      case "stepShuffle":
        return stepShuffleResult(context, { ...operand.props, phases });
      case "reachStrike":
        return reachStrike(context, { ...operand.props, phases });
      case "bearingCompress":
        return bearingCompress(context, { ...operand.props, phases });
      case "custodyLoose":
        return custodyLoose(context, { ...operand.props, phases });
      case "scoot":
        return baseScoot(context, { ...operand.props, phases });
      case "swim":
        return prepareBaseSwim(context, { ...operand.props, phases });
      case "kneel":
        return baseKneel(context, { ...operand.props, phases });
      case "standingEntry":
        return withContactWarnings(
          prepareEnteredStandingBase(context, { ...operand.props, phases }),
          operand.timing,
        );
      case "stanceSupport": {
        const outcome: ReturnType<typeof baseSupport> = baseSupport(
          context,
          operand.props,
        );
        if (!outcome.success) return outcome;
        const defaults: typeof operand.defaults = operand.defaults;
        return defaults === undefined
          ? outcome
          : {
              ...outcome,
              value: {
                ...outcome.value,
                defaults: [...outcome.value.defaults, ...defaults],
              },
            };
      }
      case "actionPlan":
        return prepareMotionActionPlan(context, operand.props);
      case "brace":
        return baseBrace(
          context,
          { ...operand.props, phases },
          operand.anticipation,
        );
      case "glide":
        return withContactWarnings(
          baseGlide(context, { ...operand.props, phases }),
          operand.timing,
        );
      case "flightLand":
        return prepareFlightLand(context, phases, operand.props, path);
      case "travel": {
        const retain: typeof operand.retain = operand.retain;
        if (retain !== undefined && (!supportedBase || retain !== "trackEnd"))
          return refuseHumanMotion({
            kind: "parameter", axis: `${path}.retain`, value: retain,
            reason: "a shortened travel clock requires a supported base",
            fix: "bind trackEnd at the supported base or omit retain",
          }, context.offset);
        const fit: ReturnType<typeof baseTravel> = baseTravel(context, {
          ...operand.props,
          phases,
        });
        const travel: typeof fit = retain === "trackEnd"
          ? retainHumanTravelClock(fit, phases.end)
          : fit;
        const prior: typeof operand.prior = operand.prior;
        return prior === undefined
          ? travel
          : withContactWarnings(travel, ...prior);
      }
      case "stepLocomote":
        return withContactWarnings(
          stepLocomote(context, { ...operand.props, phases }),
          operand.timing,
        );
      case "reachPoint":
        return reachPoint(context, { ...operand.props, phases });
      case "traceSwipe":
        return traceSwipe(context, { ...operand.props, phases });
      case "swing":
        return prepareBaseHangingSwing(context, { ...operand.props, phases });
      case "hang":
        return baseHang(context, { ...operand.props, phases });
      case "handClose":
        return prepareHumanClosure(context, phases, operand, path);
      case "reachOverHead":
        return prepareHumanReachOverHead(context, { ...operand.props, phases });
      case "reachThread":
        return prepareHumanReachThread(context, { ...operand.props, phases });
      case "custodyGive":
        return custodyGive(context, { ...operand.props, phases });
      case "custodyReceive":
        return custodyReceive(context, { ...operand.props, phases });
      case "custodyLaunch":
        return custodyLaunch(context, { ...operand.props, phases });
      case "handShape":
        return handShape(context, { ...operand.props, phases });
      case "traceAlong":
        return traceAlong(context, { ...operand.props, phases });
      case "custodyPlace":
        return custodyPlace(context, { ...operand.props, phases });
      case "custodyMove":
        return custodyMove(context, { ...operand.props, phases });
      case "moveHeld": {
        const { context: owner, prop, axis, side }: typeof operand.held = operand.held;
        const held: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(
          owner,
          {
            prop,
            axis,
            ...(side === undefined ? {} : { side }),
          },
        );
        if (!held.success) return held;
        const { support, ...path }: typeof operand.props = operand.props;
        return custodyMove(context, {
          ...path, phases, prop, lead: held.value,
          ...(support === undefined ? {} : {
            support: { ...support, side: held.value === "left" ? "right" : "left" },
          }),
        });
      }
      case "custodyShare":
        return prepareCustodyShareResult(context, { ...operand.props, phases });
      case "handDriveHeld":
        return handDriveHeld(context, { ...operand.props, phases });
      case "lieDown":
        return baseLieDown(context, { ...operand.props, phases });
      case "support":
        return baseSupport(context, { ...operand.props, phases });
      case "poseKeys":
        return poseKeysResult(context, { ...operand.props, phases });
      case "drive":
        return prepareHumanDriveKeys(context, phases, operand.props, path);
      case "gestureBind": {
        const bound: ReturnType<typeof operand.stroke.bind> = operand.stroke.bind(
          operand.phases,
          beneath,
        );
        return bound.success ? { ...bound, value: bound.value.part } : bound;
      }
      case "add": {
        const result: ReturnType<typeof poseAdd> = poseAdd(context, {
          ...operand.props,
          phases,
        });
        if (!result.success) return result;
        const defaults: typeof operand.defaults = operand.defaults;
        return defaults === undefined
          ? result
          : {
              ...result,
              value: {
                ...result.value,
                defaults: [...result.value.defaults, ...defaults],
              },
            };
      }
      case "of":
        return prepareHumanRepeatedStroke(context, {
          ...operand.props,
          phases,
        });
      case "handSequence":
        return prepareHumanHandSequence(context, { ...operand.props, phases });
      case "reachFace":
        return prepareHumanReachFace(context, { ...operand.props, phases });
      case "custodyCarry":
        return prepareCustodyCarry(context, { ...operand.props, phases });
      case "trunkCrouch":
        return prepareAuthoredHumanTrunkCrouch(context, {
          ...operand.props,
          phases,
        });
      case "contact": {
        const props: typeof operand.props = operand.props;
        const { part: region, kind }: typeof props = props;
        const from: number = phases.time(props.start);
        const duration: number = phases.end;
        const to: number = phases.time(props.end);
        const closingDuration: number = phases.end;
        const start: number = from / duration;
        const end: number = to / closingDuration;
        // Division can collapse adjacent seconds into the same interior
        // share or underflow a positive instant to the opening boundary.
        const validStart: boolean =
          Number.isFinite(duration) && duration > 0 && from >= 0 && from <= duration &&
          (from === 0 || start > 0);
        if (!validStart || duration !== closingDuration || !(from <= to &&
          to <= duration) ||
            (from < to && start === end))
          return refuseHumanMotion({
            kind: "parameter",
            axis: `${path}.props.${validStart ? "end" : "start"}`,
            value: [from, to],
            reason: "the clock cannot represent the ordered contact bounds as shares",
            fix: "supply ordered instants on a positive finite clock with distinct shares for distinct instants",
          }, context.offset);
        return prepareHumanPart({
          contacts: [{ part: region, kind, start, end, support: props.support }],
        });
      }
      case "reachArm": {
        if (operand.projection === undefined)
          return reachArm(context, { ...operand.props, phases });
        const plan: ReturnType<typeof reachPrepareArm> = reachPrepareArm(
          context,
          { ...operand.props, phases },
        );
        return plan.success ? { ...plan, value: plan.value.part } : plan;
      }
      case "gripOn": {
        const mode: typeof operand.beneath = operand.beneath;
        if (beneath !== undefined && mode !== "only")
          context = extendHumanAuthoringContext(context, beneath);
        if (!mode) return gripOn(context, { ...operand.props, phases });
        if (beneath?.length !== 1) return refuseHumanMotion({
          kind: "parameter", axis: `${path}.beneath`, value: mode,
          reason: "a bound grip needs exactly one underlying part",
          fix: "select a single accepted slot with over",
        }, context.offset);
        return gripOn(context, {
          ...operand.props,
          phases,
          beneath: beneath[0]!,
        });
      }
      case "footPlant":
        return footPlant(context, { ...operand.props, phases });
      case "lookTilt":
        return prepareHumanLookTilt(context, { ...operand.props, phases });
      case "lookAt":
        return prepareHumanLookAt(context, { ...operand.props, phases });
      case "gripDrive":
        return prepareGripDrive(context, { ...operand.props, phases });
      case "handBack":
        return gripHandBack(context, { ...operand.props, phases });
      default:
        return refuseHumanMotion({
          kind: "parameter",
          axis: path,
          value: type,
          reason: `the compiler has no service for "${type}" yet`,
          fix: "declare the outcome with an operation the compiler serves",
        }, context.offset);
    }
  }
  return refuseHumanMotion(
    {
      kind: "parameter",
      axis: path,
      value: type,
      reason: "the binding does not supply the requested operation",
      fix: `supply a ${operation} operand at this index`,
    },
    context.offset,
  );

  /** Run an operation stated inside this one, under its own address. */
  function nested(
    inner: IAutoMovieMotionHumanOperand<Instant>,
    address: string,
  ): IAutoMovieMotionHumanAuthoring.IPartOutcome {
    return prepareHumanOperand(
      context,
      phases,
      inner.type,
      inner,
      index,
      group,
      supportedBase,
      beneath,
      address,
    );
  }
}
