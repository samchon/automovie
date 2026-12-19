import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartHoldsProp,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanEntryHeld } from "../../action-entry/admitHumanEntryHeld";
import { prepareBaseClimb } from "../../action-preparation/prepareBaseClimb";
import { prepareBaseHangingSwing } from "../../action-preparation/prepareBaseHangingSwing";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareHumanReachThread } from "../../action-preparation/prepareHumanReachThread";
import { prepareHumanReachOverHead } from "../../apparel/overhead/prepareHumanReachOverHead";
import { prepareHumanOpenPalmReturn } from "../../arm-targeting/prepareHumanOpenPalmReturn";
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
import { prepareBaseSupport } from "../support/prepareBaseSupport";
import { prepareBaseTravel } from "../support/prepareBaseTravel";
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
import { prepareFootPlant } from "../support/prepareFootPlant";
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
import { measureFrameTargetDistance } from "../../reference-frames/measureFrameTargetDistance";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanMeetingLinkPart } from "../../linked-meeting/readHumanMeetingLinkPart";
import { preparePoseAdd } from "./preparePoseAdd";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { preparePoseKeys } from "./preparePoseKeys";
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
import { reachStrike } from "../../reach/reachStrike";
import { prepareRepeatedStroke } from "../timing/prepareRepeatedStroke";
import { prepareStairClimb } from "../../stair-contact/prepareStairClimb";
import { stepLocomote } from "../../step/stepLocomote";
import { stepShuffleResult } from "../../step/stepShuffleResult";
import { prepareBaseSwim } from "../../surface-swim/prepareBaseSwim";
import { prepareTraceAlong } from "../path/prepareTraceAlong";
import { prepareTraceSwipe } from "../path/prepareTraceSwipe";
import { prepareTrunkCrouch } from "../reach/trunk/prepareTrunkCrouch";
import { prepareTrunkLean } from "../reach/trunk/prepareTrunkLean";
import { prepareTrunkTurn } from "../reach/trunk/prepareTrunkTurn";
import { hatchJointLimits } from "../coupled/hatchJointLimits";
import { prepareJointLimits } from "../coupled/prepareJointLimits";
import { prepareKeepClear } from "../coupled/prepareKeepClear";
import { prepareMeetingPose } from "../coupled/prepareMeetingPose";
import { measureFlightTakeoffRelease } from "../flight/measureFlightTakeoffRelease";
import { prepareFlight } from "../flight/prepareFlight";
import { prepareFlightFall } from "../flight/prepareFlightFall";
import { bindWalkRoute } from "../../step/bindWalkRoute";
import { prepareFlightBounce } from "../flight/bounce/prepareFlightBounce";
import { prepareFlightImpact } from "../flight/impact/prepareFlightImpact";
import { prepareFlightLand } from "../flight/prepareFlightLand";
import { prepareFlightLeap } from "../flight/leap/prepareFlightLeap";
import { prepareFlightTakeoff } from "../flight/prepareFlightTakeoff";
import { prepareFlightTether } from "../flight/tether/prepareFlightTether";
import { prepareCustodyBend } from "../grip/prepareCustodyBend";
import { prepareCustodyTool } from "../grip/prepareCustodyTool";
import { prepareCustodyTransfer } from "../grip/prepareCustodyTransfer";
import { prepareStayBetween } from "../occurrence/prepareStayBetween";
import { prepareOfferLimb } from "../offer/prepareOfferLimb";
import { prepareWarpEffector } from "../path/prepareWarpEffector";
import { prepareWarpRoot } from "../path/prepareWarpRoot";
import { prepareAnswerForce } from "../physics/prepareAnswerForce";
import { prepareBalanceKeep } from "../physics/prepareBalanceKeep";
import { prepareBalanceLeanInto } from "../physics/prepareBalanceLeanInto";
import { prepareFollow } from "../physics/prepareFollow";
import { prepareTumble } from "../physics/prepareTumble";
import { prepareAim } from "../reach/prepareAim";
import { entersOneFooted } from "./entersOneFooted";
import { addressOperandFindings } from "./addressOperandFindings";
import { holdsEntryProp } from "./holdsEntryProp";
import { humanOperandPath } from "./humanOperandPath";
import { prepareEnteredStandingBase } from "./prepareEnteredStandingBase";
import { prepareHumanClosure } from "./prepareHumanClosure";
import { prepareHumanDriveKeys } from "./prepareHumanDriveKeys";
import { prepareImmersed } from "./prepareImmersed";
import { preparePressSites } from "./preparePressSites";
import { readHumanSide } from "./readHumanSide";

/**
 * Run one reached operation against its bound clock, preserving the source operand address.
 *
 * @param takeoff The takeoff a flight is layered over, whose release it leaves
 *   with, and the context the takeoff was prepared in.
 */
export function prepareHumanOperand<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  operation: IAutoMovieMotionHumanOperand["type"],
  operand: IAutoMovieMotionHumanOperand<Instant> | undefined,
  index: number,
  group?: number,
  path: string = humanOperandPath(index, group),
  takeoff?: {
    readonly props: IAutoMovieMotionHumanFlight.ITakeoff<Instant>;
    readonly context: IAutoMovieMotionHumanActionContext;
  },
): IAutoMovieMotionHumanAuthoring.IPartOutcome {
  // An operation that reads only its props answers on their fields.
  const own = <Value, Partial>(
    result: IAutoMovieResult<Value, IAutoMovieMotionError, Partial>,
  ): IAutoMovieResult<Value, IAutoMovieMotionError, Partial> =>
    addressOperandFindings(path, result);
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
  // A sided operand states the bound operation once for each side.
  if (type === "sided" && operation !== "sided") {
    const side: ReturnType<typeof readHumanSide> = readHumanSide(
      context,
      operand.by,
      `${path}.by`,
    );
    if (!side.success) return side;
    return prepareHumanOperand(
      context,
      phases,
      operation,
      operand[side.value],
      index,
      group,
      `${path}.${side.value}`,
      takeoff,
    );
  }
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
      case "holdsProp":
        return chosen(
          holdsEntryProp(context.entry.holds, operand.prop, operand.side),
          operand,
        );
      case "oneFooted":
        return chosen(entersOneFooted(context), operand);
      case "jointLimits":
        return prepareJointLimits(
          context,
          phases,
          hatchJointLimits(operand, { path }),
        );
      case "defaults":
        // The occurrence replaced them before its clock and publishes them.
        return prepareHumanPart({});
      case "cue":
        // The cue moves no part of the body: the cued entity answers it at
        // its instant on this clock.
        return prepareHumanPart({
          cues: [
            {
              entity: operand.props.entity,
              name: operand.props.name,
              time: phases.time(operand.props.time),
            },
          ],
        });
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
        return own(reachLeg(context, { ...operand.props, phases }));
      case "balanceLeanInto":
        return prepareBalanceLeanInto(context, phases, operand.props, path);
      case "answerForce":
        return prepareAnswerForce(context, phases, operand.props, path);
      case "meetingLink":
        return own(readHumanMeetingLinkPart(context, { ...operand.props, phases }));
      case "reachBoth": {
        const clock: IAutoMovieMotionHumanPhases<Instant> = operand.clock ??
          phases;
        const props: typeof operand.props = operand.props;
        return own(reachBoth(context, {
          left: { ...props.left, phases: clock },
          right: { ...props.right, phases: clock },
        }));
      }
      case "handFasten":
        return own(prepareHumanHandFasten(context, { ...operand.props, phases }));
      case "handSeparatingZip":
        return own(prepareHumanSeparatingZip(context, { ...operand.props, phases }));
      case "custodyRegrip":
        return own(custodyRegrip(context, { ...operand.props, phases }));
      case "custodyBend":
        return prepareCustodyBend(context, phases, operand.props, path);
      case "custodyTool":
        return prepareCustodyTool(context, phases, operand.props, path);
      case "custodyTransfer":
        return prepareCustodyTransfer(context, phases, operand.props, path);
      case "custodyJuggle":
        return own(prepareCustodyJuggle(
          context,
          { ...operand.props, phases },
          ballistic,
        ));
      case "gripDriveTool":
        return own(gripDriveTool(context, { ...operand.props, phases }));
      case "trunkLean":
        return own(prepareTrunkLean(context, {
          ...operand.props,
          phases,
        }));
      case "footSlide":
        return own(footSlide(context, { ...operand.props, phases }));
      case "custodyPush":
        return own(prepareCustodyPush(context, { ...operand.props, phases }));
      case "footwork":
        return own(baseFootwork(context, { ...operand.props, phases }));
      case "balanceKeep":
        return prepareBalanceKeep(context, phases, operand.props, path);
      case "bearingBear":
        return own(bearingBear(context, { ...operand.props, phases }));
      case "trunkTurn":
        return own(prepareTrunkTurn(context, {
          ...operand.props,
          phases,
        }));
      case "stepOver":
        return own(prepareStepOver(context, { ...operand.props, phases }));
      case "roll":
        return own(baseRoll(context, { ...operand.props, phases }));
      case "ride":
        return own(baseRide(context, { ...operand.props, phases }));
      case "custodyStrike":
        return own(custodyStrike(context, { ...operand.props, phases }));
      case "trunkHead":
        return own(prepareAuthoredHumanHeadPlacement(context, {
          ...operand.props,
          phases,
        }));
      case "footBounce":
        return own(footBounce(context, { ...operand.props, phases }));
      case "reachOpenPalmReturn": {
        const { target, setback, ...palm } = operand.props;
        const ready: number = phases.time(palm.time);
        const frame: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
          prepareReferenceFrameAt(context, { target })(ready);
        if (!frame.success) return frame;
        const distance: IAutoMovieResult<number, IAutoMovieMotionError, null> =
          setback === undefined
            ? { success: true, value: 0 }
            : typeof setback === "number"
              ? { success: true, value: setback }
              : measureFrameTargetDistance(context, `${path}.setback`, setback);
        if (!distance.success) return withContactWarnings(distance, frame);
        return withContactWarnings(prepareHumanOpenPalmReturn(context, {
          ...palm,
          frame: frame.value,
          ...(setback === undefined ? {} : { setback: distance.value }),
          phases,
        }), frame, distance);
      }
      case "stand":
        return own(baseStand(context, { ...operand.props, phases }));
      case "lieOn":
        return own(baseLieOn(context, { ...operand.props, phases }));
      case "climb":
        return own(prepareBaseClimb(context, { ...operand.props, phases }));
      case "stepClimb":
        return own(prepareStairClimb(context, { ...operand.props, phases }));
      case "board":
        return own(prepareStepBoard(context, { ...operand.props, phases }));
      case "crawlDown":
        return own(prepareBaseCrawlDescent(context, { ...operand.props, phases }));
      case "fly":
        return own(baseFly(context, { ...operand.props, phases }));
      case "custodyCradle":
        return own(prepareCustodyCradle(context, { ...operand.props, phases }));
      case "standUp":
        return own(baseStandUp(context, { ...operand.props, phases }));
      case "stepShuffle":
        return own(stepShuffleResult(context, { ...operand.props, phases }));
      case "reachStrike":
        return own(reachStrike(context, { ...operand.props, phases }));
      case "bearingCompress":
        return own(bearingCompress(context, { ...operand.props, phases }));
      case "custodyLoose":
        return own(custodyLoose(context, { ...operand.props, phases }));
      case "scoot":
        return own(baseScoot(context, { ...operand.props, phases }));
      case "swim":
        return own(prepareBaseSwim(context, { ...operand.props, phases }));
      case "kneel":
        return own(baseKneel(context, { ...operand.props, phases }));
      case "standingEntry":
        return own(prepareEnteredStandingBase(context, {
          ...operand.props,
          phases,
        }));
      case "stanceSupport": {
        const outcome: ReturnType<typeof prepareBaseSupport> = own(prepareBaseSupport(
          context,
          operand.props,
        ));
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
      case "brace":
        return own(baseBrace(
          context,
          { ...operand.props, phases },
          operand.anticipation,
        ));
      case "glide":
        return own(baseGlide(context, { ...operand.props, phases }));
      case "follow":
        return prepareFollow(context, phases, operand.props, path);
      case "walkSchedule": {
        const walked = own(bindWalkRoute(operand.props)(context));
        if (!walked.success && walked.value === null) return { ...walked, value: null };
        const { phases: clock, base } = walked.value!;
        if (clock.end !== phases.end)
          return refuseHumanMotion({
            kind: "parameter",
            axis: path,
            value: phases.end,
            reason: "the walking schedule must span its natural clock",
            fix: "use the walk schedule as the action's sole fixed phase length",
          }, context.offset);
        return { ...walked, value: base };
      }
      case "flightBounce":
        return own(prepareFlightBounce(context, { ...operand.props, phases }));
      case "flightImpact":
        return own(prepareFlightImpact(context, { ...operand.props, phases }));
      case "flightLeap":
        return own(prepareFlightLeap(context, { ...operand.props, phases }));
      case "flightTether":
        return own(prepareFlightTether(context, { ...operand.props, phases }));
      case "flightLand":
        return prepareFlightLand(context, phases, operand.props, path);
      case "flightFall":
        return prepareFlightFall(context, phases, operand.props, path);
      case "flightTakeoff":
        return prepareFlightTakeoff(context, phases, operand.props, path);
      case "flight": {
        if (takeoff === undefined)
          return prepareFlight(context, phases, operand.props, undefined, path);
        // The same push the flight's phase was timed from, read as the
        // takeoff read it, before the flight was layered over it.
        const { props: push, context: pushed } = takeoff;
        const window = readHumanValidation(context, () => ({
          start: phases.time(push.start),
          time: phases.time(push.time),
          ...(push.lowest === undefined ? {} : { lowest: phases.time(push.lowest) }),
        }));
        if (!window.success) return window;
        const release: ReturnType<typeof measureFlightTakeoffRelease> =
          measureFlightTakeoffRelease(pushed, push, window.value, `${path}.takeoff`);
        if (!release.success) return withContactWarnings(release, window);
        return withContactWarnings(
          prepareFlight(context, phases, operand.props, release.value, path),
          window,
          release,
        );
      }
      case "travel":
        return own(prepareBaseTravel(context, { ...operand.props, phases }));
      case "stepLocomote":
        return own(stepLocomote(context, { ...operand.props, phases }));
      case "reachPoint":
        return own(reachPoint(context, { ...operand.props, phases }));
      case "traceSwipe":
        return own(prepareTraceSwipe(context, { ...operand.props, phases }));
      case "swing":
        return own(prepareBaseHangingSwing(context, { ...operand.props, phases }));
      case "hang":
        return own(baseHang(context, { ...operand.props, phases }));
      case "handClose":
        return prepareHumanClosure(context, phases, operand, path);
      case "reachOverHead":
        return own(prepareHumanReachOverHead(context, { ...operand.props, phases }));
      case "reachThread":
        return own(prepareHumanReachThread(context, { ...operand.props, phases }));
      case "custodyGive":
        return own(custodyGive(context, { ...operand.props, phases }));
      case "custodyReceive":
        return own(custodyReceive(context, { ...operand.props, phases }));
      case "custodyLaunch":
        return own(custodyLaunch(context, { ...operand.props, phases }));
      case "handShape":
        return own(handShape(context, { ...operand.props, phases }));
      case "traceAlong":
        return own(prepareTraceAlong(context, { ...operand.props, phases }));
      case "custodyPlace":
        return own(custodyPlace(context, { ...operand.props, phases }));
      case "custodyMove":
        return own(custodyMove(context, { ...operand.props, phases }));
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
        return own(custodyMove(context, {
          ...path, phases, prop, lead: held.value,
          ...(support === undefined ? {} : {
            support: { ...support, side: held.value === "left" ? "right" : "left" },
          }),
        }));
      }
      case "custodyShare":
        return own(prepareCustodyShareResult(context, { ...operand.props, phases }));
      case "handDriveHeld":
        return own(handDriveHeld(context, { ...operand.props, phases }));
      case "lieDown":
        return own(baseLieDown(context, { ...operand.props, phases }));
      case "support":
        return own(prepareBaseSupport(context, { ...operand.props, phases }));
      case "poseKeys":
        return own(preparePoseKeys(context, { ...operand.props, phases }));
      case "drive":
        return prepareHumanDriveKeys(context, phases, operand.props, path);
      case "add": {
        const result: ReturnType<typeof preparePoseAdd> = own(preparePoseAdd(context, {
          ...operand.props,
          phases,
        }));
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
        return own(prepareRepeatedStroke(context, {
          ...operand.props,
          phases,
        }));
      case "handSequence":
        return own(prepareHumanHandSequence(context, { ...operand.props, phases }));
      case "reachFace":
        return own(prepareHumanReachFace(context, { ...operand.props, phases }));
      case "custodyCarry":
        return own(prepareCustodyCarry(context, { ...operand.props, phases }));
      case "trunkCrouch":
        return own(prepareTrunkCrouch(context, {
          ...operand.props,
          phases,
        }));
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
      case "reachArm":
        return own(reachArm(context, { ...operand.props, phases }));
      case "gripOn":
        return own(gripOn(context, { ...operand.props, phases }));
      case "footPlant":
        return own(prepareFootPlant(context, { ...operand.props, phases }));
      case "lookTilt":
        return own(prepareHumanLookTilt(context, { ...operand.props, phases }));
      case "lookAt":
        return own(prepareHumanLookAt(context, { ...operand.props, phases }));
      case "gripDrive":
        return own(prepareGripDrive(context, { ...operand.props, phases }));
      case "handBack":
        return own(gripHandBack(context, { ...operand.props, phases }));
      case "tumble":
        return own(prepareTumble(context, { ...operand.props, phases }));
      case "immersed":
        return prepareImmersed(context, phases, operand.props);
      case "pressSites":
        return preparePressSites(context, phases, operand.props, path);
      case "bearPerson":
      case "coast":
      case "crawl":
      case "drawAcross":
      case "exertForce":
      case "intercept":
      case "lower":
      case "nestle":
      case "seatCycle":
      case "seatKeys":
      case "settle":
      case "stepLunge":
      case "strike":
      case "together":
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

  /** Run the operation the entry selects, or nothing where none is stated. */
  function chosen(
    applies: boolean,
    { then, otherwise }: Pick<
      IAutoMovieMotionHumanPartHoldsProp<Instant>,
      "then" | "otherwise"
    >,
  ): IAutoMovieMotionHumanAuthoring.IPartOutcome {
    if (applies) return nested(then, `${path}.then`);
    return otherwise === undefined
      ? prepareHumanPart({})
      : nested(otherwise, `${path}.otherwise`);
  }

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
      address,
    );
  }
}
