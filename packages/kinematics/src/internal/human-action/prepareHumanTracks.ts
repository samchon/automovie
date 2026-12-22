import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as RomOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom, AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanLimb,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodySupports } from "../body-solve/IBodySupports";
import { isBar } from "../human-bar/isBar";
import { prepareBar } from "../human-bar/prepareBar";
import { prepareBrace } from "../human-bracing/prepareBrace";
import { prepareCrawl } from "../floor-descent/prepareCrawl";
import { prepareLieDown } from "../floor-descent/prepareLieDown";
import { prepareLieOn } from "../floor-descent/prepareLieOn";
import { prepareLongRoll } from "../floor-descent/prepareLongRoll";
import { prepareTumbleTrack } from "../floor-descent/prepareTumbleTrack";
import { prepareImmersedTrack } from "../human-swim/prepareImmersedTrack";
import { prepareSwimTrack } from "../human-swim/prepareSwimTrack";
import { prepareSwingTrack } from "../human-swing/prepareSwingTrack";
import { prepareFollow } from "../human-follow/prepareFollow";
import { carriedParts } from "../human-interruption/carriedParts";
import type { ICutCarry } from "../human-interruption/ICutCarry";
import type { ICutDecay } from "../human-interruption/ICutDecay";
import { layCutRoot } from "../human-interruption/layCutRoot";
import { prepareCutCarry } from "../human-interruption/prepareCutCarry";
import { prepareCutRemainder } from "../human-interruption/prepareCutRemainder";
import { uncutRow } from "../human-interruption/uncutRow";
import { prepareAnswerForce } from "../human-force/prepareAnswerForce";
import { prepareHanging } from "../human-hanging/prepareHanging";
import { prepareHangingRelease } from "../human-hanging/prepareHangingRelease";
import { enteredSupports } from "./enteredSupports";
import { enteredCount } from "./enteredCount";
import { isHanging } from "./isHanging";
import { isMount } from "../human-mount/isMount";
import { contactHands } from "../human-hand/contactHands";
import { digitChains } from "../human-hand/digitChains";
import { handPreset } from "../human-hand/handPreset";
import { prepareHandKeys } from "../human-hand/prepareHandKeys";
import { prepareLadderClimbTrack } from "../human-climb/prepareLadderClimbTrack";
import { prepareAerialTrack } from "../human-aerial/prepareAerialTrack";
import { prepareSupport } from "../human-support/prepareSupport";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { trackTravel } from "../human-travel/trackTravel";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { layTrunkOver } from "./layTrunkOver";
import { prepareContactLean } from "./prepareContactLean";
import { prepareAddSequence } from "./prepareAddSequence";
import { prepareLeanSequence } from "./prepareLeanSequence";
import { prepareLimbFit } from "./prepareLimbFit";
import { prepareLook } from "./prepareLook";
import { prepareOpenPalm } from "./prepareOpenPalm";
import { prepareTrunk } from "./prepareTrunk";
import { poseKeys } from "./poseKeys";

type Keys = Omit<NonNullable<ReturnType<typeof poseKeys>>, "jointRates">;
type Track = {
  keys: Keys;
  stop: number;
  /** Where another action cut it and its rest went on beneath that one, but for the joints that the cut keeps. */
  cut?: number;
  goesOn?: (bone: Bone) => boolean;
  /** The root that it moves from over a support, and whether it is over by the time that the support is. */
  over?: { readonly entry: Reader.ISubject["root"]; readonly within: boolean };
  fixedChannels?: boolean;
  additive?: ReadonlyMap<Bone, readonly [number, number, number]>;
};

/** `close` is where its movement ends, which is later than its row where the rest goes on beneath another action. */
type Support = { entered: readonly IAutoMovieJointPose[]; row: Reader.IAction; close: number; track: ISupportTrack; exit: ITravelPose };
/** The actions up to an interrupted one, whose movement ends at `end`. */
type Rest = { readonly end: number; readonly tracks: number; readonly supports: number };
type Cut = ICutDecay & { readonly time: number; readonly rest?: Rest };
const chains = ["leftLeg", "rightLeg", "leftArm", "rightArm"] as const;
const zero = { x: 0, y: 0, z: 0 };
const LEGS = /Leg|Foot|Toes/;
const AXES = ["flexion", "abduction", "twist"] as const;
/** Seconds between two poses that give a rate, where truncation and rounding of the difference balance. */
const STEP: number = Math.cbrt(Number.EPSILON);
// Prieto et al. (1996) measured quiet-stance sway in millimetres; flag authored
// sway roughly an order of magnitude above that band as a retained warning witness.
const QUIET_SWAY_MAXIMUM = 0.05;

type Goal = Pick<IAutoMovieHumanLimbGoal, "point" | "bend" | "rotation" | "reach" | "contact" | "limits">;
type Hold = { limb: AutoMovieHumanLimb; start: number; end: number; action: string; goal: Goal };
type Fit = NonNullable<ReturnType<typeof prepareLimbFit>>;

export function prepareHumanTracks(
  subject: Reader.ISubject,
  rig: IRig | undefined,
  actions: readonly IHumanAction[],
  pending?: Set<IHumanAction.Part>,
  station?: (id: string, site: string | undefined, until: number, from?: number) => ReturnType<NonNullable<Parameters<typeof prepareSupport>[6]>>,
  frozen?: typeof station,
  props?: IRetainedProps,
  observe?: Parameters<typeof prepareLook>[8],
  sources?: ReadonlyMap<string, Reader.ISubject>,
  publish?: (row: Reader.IAction, instant: Reader.IAnchor) => void,
): IAutoMovieResult<ReturnType<typeof bind>, IAutoMovieCompilerFinding, null> {
  const tracks: Track[] = [];
  const contacts: Reader.IContact[] = [];
  const holds: Hold[] = [];
  const supports: Support[] = [];
  const warnings: Motion.IPlacedError[] = [];
  const programCounts = new Map<string, number>();
  const fits = new Map<AutoMovieHumanLimb, Fit>();
  function bindFit(limb: AutoMovieHumanLimb): boolean {
    if (fits.has(limb)) return true;
    const solve = rig && prepareLimbFit(rig, limb, true);
    if (!solve) return false;
    fits.set(limb, solve);
    return true;
  }
  let carried = false;
  let previousStart = 0, previousEnd = 0;
  let previousStop: number | undefined;
  let previousTouches: Reader.IContact[] | undefined;
  const digits = contactHands(actions, subject.id);
  const ordered = actions.filter((part) => part.row.performer === subject.id)
    .sort((a, b) => a.row.interval.start - b.row.interval.start);
  const opening = ordered.find((action) => action.row.overlay === null);
  let root = subject.root;
  const joints = new Map(subject.motion?.pose.joints.map((joint) => [joint.bone, joint]));
  const cuts: Cut[] = [];
  for (const action of ordered) {
    const { row, parts, travel, travelOffset = 0, carry } = action;
    const enters = row.overlay === null && ordered.some((other) => other.row.overlay === null &&
      other.row.interval.start === row.interval.end && other.row.interval.end > row.interval.end);
    // The next action enters where this one would have ended, and the rest of it goes on beneath.
    const whole = enters ? uncutRow(action) : row;
    const close = whole.interval.end;
    const resumed = whole !== row;
    const source: IHumanAction = resumed ? { ...action, row: whole } : action;
    const goesOn = resumed ? carriedParts(carry?.keep ?? [], []) : undefined;
    const interruption = goesOn && { cut: row.interval.end, goesOn };
    function stops(part: IHumanAction.Part["type"], expected: string, reason: string) {
      return motionFailure("motion.interruption", "service", part, expected, reason, [subject.id, row.action, part]);
    }
    const instance = (programCounts.get(row.program) ?? 0) + 1;
    programCounts.set(row.program, instance);
    const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
    const entered = [...joints.values()];
    const placement = root;
    const fixed = station && ((id: string, site?: string) => station(id, site, row.interval.end, row.interval.start));
    const firstContact = contacts.length;
    const trunks: Track[] = [];
    let touchdowns: Reader.IContact[] | undefined;
    // A swing carries the flight that opens where its hands let go.
    let flying = !!action.swing;
    const leans = rig && parts.length > 1 && parts.some((part) => part.type === "trunkLean")
      ? prepareLeanSequence(parts, times, placement, entered, rig) : undefined;
    if (leans && !leans.success) return leans;
    const adds = rig && parts.length > 1 && parts.some((part) => part.type === "add")
      ? prepareAddSequence(parts, times, placement, entered, rig) : undefined;
    if (adds && !adds.success) return adds;
    for (const part of parts) {
      if (part.type === "lie" && row.entryBase === "lying" &&
          parts.some((p) => p.type === "tumble" && p.props.axis === "long")) continue;
      if (part.type === "cue" || (part.type === "intercept" && action.intercept)) continue;
      if (pending && (part.type === "drive" || part.type === "keepClear")) continue;
      if (part.type === "keepClear") return motionFailure("motion.clearance", "service", row.action,
        "continuous separation on the complete declared interval",
        "The moving shapes have no certified clearance bound.");
      if (pending) {
        if (part.type === "handFasten" || part.type === "handSeparatingZip" ||
            part.type === "reachThread" || part.type === "reachOverHead" ||
            part.type === "custodyCradle" || part.type === "custodyStrike" || part.type === "custodyRegrip" ||
            part.type === "gripOn" || part.type === "custodyLaunch" || part.type === "custodyLoose" ||
            part.type === "custodyTransfer" || part.type === "custodyPlace" ||
            part.type === "custodyGive" || part.type === "custodyReceive" ||
            part.type === "custodyPush" || part.type === "custodyMove" || part.type === "custodyCarry" || part.type === "custodyShare" ||
            part.type === "custodyBend" || part.type === "custodyJuggle" || part.type === "withdraw" ||
            part.type === "moveHeld" || (part.type === "claim" && part.props.role === "grip")) {
          if (resumed) return stops(part.type, "a redirected movement of joints or a reach of an arm",
            "The rest of what the hands do with this thing cannot go on beneath the next action.");
          continue;
        }
        if (part.type === "handSequence" && part.props.prop !== undefined) pending.add(part);
        if (part.type === "bearingCompress" || part.type === "fingerOverlay") {
          pending.add(part);
          continue;
        }
        if (part.type === "bearPerson" || part.type === "ride" || isMount(action, part) ||
            (part.type === "stand" && part.props.on !== undefined)) {
          carried = true;
          pending.add(part);
          continue;
        }
        const fistSide = part.type === "strike" && part.props.effector?.type === "hand" &&
          part.props.effector.surface === "fist" ? part.props.effector.side : undefined;
        const fistFlexion = fistSide !== undefined
          ? handPreset(digitChains(fistSide), "fist")[`${fistSide}IndexProximal`]?.[0]
          : undefined;
        const fistStrike = fistSide !== undefined && fistFlexion !== undefined && !digits.has(fistSide) &&
          rig?.parents.has(`${fistSide}IndexProximal`) &&
          !entered.some((j) => j.bone === `${fistSide}IndexProximal` &&
            (j.flexion ?? 0) >= fistFlexion - RomOps.ROM_TOLERANCE) &&
          !parts.some((other) => (other.type === "handShape" || other.type === "handSequence") &&
            other.props.side === fistSide);
        if ((part.type === "footPlant" && parts.some((p) => p.type === "ride")) || part.type === "bearingBear" ||
            part.type === "strike" || part.type === "reachStrike" || part.type === "offerLimb" || part.type === "custodyTool" ||
            part.type === "typing" || part.type === "voice" || part.type === "pressSites" || part.type === "drawAcross" ||
            part.type === "gripDrive" || part.type === "gripDriveTool" || part.type === "reachFace" ||
            part.type === "handClose" || part.type === "handDriveHeld" || part.type === "traceAlong" ||
            part.type === "traceSwipe" || part.type === "reachPoint" ||
            ((part.type === "handShape" || part.type === "handSequence") && digits.has(part.props.side)) ||
            part.type === "aim" || part.type === "of" || part.type === "reachArm" || part.type === "meetingLink" ||
            (part.type === "limb" && (part.props.on || part.props.alternatives))) {
          pending.add(part);
          if (!fistStrike && (part.type !== "reachArm" || (part.props.shape !== "flat" && part.props.shape !== "point" &&
              part.props.shape !== "fist"))) continue;
        }
      }
      const base = part.type === "stand" && !part.props.on && !part.props.side
        ? { type: "enteredStanding", props: {} } as const : part;
      if (part.type === "stand" && !part.props.on && !part.props.side &&
          part.props.sway !== undefined && part.props.sway > QUIET_SWAY_MAXIMUM) {
        warnings.push({
          domain: "motion",
          kind: "parameter",
          severity: "warning",
          performer: subject.id,
          act: row.program,
          instance,
          path: "sway",
          segments: [],
          sources: [],
          iterations: [],
          axis: "sway",
          value: part.props.sway,
          feasible: { kind: "range", minimum: 0, maximum: QUIET_SWAY_MAXIMUM, unit: "m" },
          expected: `a quiet-stance sway at most ${QUIET_SWAY_MAXIMUM} m`,
          reason: "the standing sway is large for quiet stance",
          fix: "use quiet-stance sway or author a deliberate weight shift",
          location: { subject: subject.id, filmTime: row.entry, point: { ...placement.position } },
        });
      }
      if (base.type === "entered" || base.type === "enteredStanding" || base.type === "standingEntry") {
        const required = "require" in base.props ? base.props.require : undefined;
        if ((base.type !== "entered" && row.entryBase !== "standing") ||
            (required?.base && (!row.entryBase || (typeof required.base === "string"
              ? required.base !== row.entryBase : !required.base.includes(row.entryBase)))))
          return motionFailure("motion.entry", "parameter", subject.id,
            "a compatible base", "The previous action left a different support state.");
        if (pending || (!required?.partner?.length && !required?.free?.length && !required?.held?.length &&
            !required?.bearing?.length && !required?.hoist)) {
          const incoming = contacts.slice(previousStart, previousEnd);
          if (previousTouches) incoming.push(...previousTouches);
          const entry = enteredSupports(action, base, incoming, fixed,
            opening === action && rig && subject.bones
              ? { rig, root: placement, bones: subject.bones } : undefined, previousStop);
          if (!entry.success) return entry;
          for (const contact of entry.value) {
            if (contact.start === contact.end) (touchdowns ??= []).push(contact);
            else contacts.push(contact);
          }
          continue;
        }
      }
      if (part.type === "follow" && rig) {
        const result = prepareFollow(source, part, rig, placement, entered, tracks);
        if (!result.success) return result;
        const stop = Math.min(result.value.end, close);
        for (const joint of leftBy({ keys: result.value, stop, ...interruption }).joints) joints.set(joint.bone, joint);
        tracks.push({ keys: result.value, stop, ...interruption });
        continue;
      }
      const air = part.type === "flight" || part.type === "flightTakeoff" ||
        part.type === "flightFall" || part.type === "flightLand" ||
        (part.type === "glide" && part.props.on.type === "body" && !!action.aerial?.slide);
      if ((air || part.type === "immersed") && flying) continue;
      const foot = part.type === "reachLeg" || part.type === "footBounce" || part.type === "footPlant" ||
        part.type === "footSlide" || part.type === "stepShuffle" || part.type === "stepLunge";
      const reaction = part.type === "trunkLean" && part.props.toward?.type === "target" && part.props.share === "hips";
      const ground = part.type === "brace" || part.type === "crawlDown" || part.type === "crawl" ||
        part.type === "lieDown" || part.type === "lieOn" || part.type === "standUp" || part.type === "scoot" ||
        part.type === "answerForce" || reaction;
      const travels = (part.type === "travel" || part.type === "stepClimb" || part.type === "stepOver") && !!travel;
      if ((travels || part.type === "support" || part.type === "footwork" || part.type === "tumble" || part.type === "swim" || part.type === "immersed" || part.type === "swing" || foot || ground ||
          part.type === "stepOver" || part.type === "stepClimb" || part.type === "climb" || air) &&
          rig?.skeleton && rig.resolve) {
        const hanging = isHanging(part);
        const drop = air && row.entryBase === "hanging" && parts.some((p) => p.type === "flightFall");
        // Steps laid on a prop stand where it stood, so it has to keep still under them.
        if (travels && travel.on !== undefined && !fixed?.(travel.on))
          return motionFailure("motion." + part.type, "service", travel.on, "a prop that stands still under the steps",
            "The steps are laid on the prop as it stands when the action opens.",
            ["props", "on"]);
        const result = travels
          ? trackTravel(travel, { row: whole, rig, root: placement, joints: entered, end: times.get("end") ?? row.interval.end,
            bones: rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: entered }) }, travelOffset,
            travel.on === undefined ? undefined : { kind: "prop", subject: travel.on })
          : hanging && part.type === "support"
          ? prepareHanging(source, part, rig, placement, entered, contacts, fixed)
          : part.type === "support" && isBar(action, part)
            ? prepareBar(source, part, rig, placement, entered, contacts, fixed)
          : part.type === "swing" && action.swing
            ? prepareSwingTrack(action.swing, part, rig, source, placement, entered, contacts, fixed)
          : drop ? prepareHangingRelease(source, rig, placement, entered, contacts, fixed)
          : (part.type === "lieDown" && row.entryBase === "lying") ||
            (part.type === "tumble" && part.props.axis === "long")
            ? prepareLongRoll(source, part, rig, placement, entered)
          : part.type === "lieDown" ? prepareLieDown(source, part, rig, placement, entered)
          : part.type === "lieOn" ? prepareLieOn(source, part, rig, supports.at(-1), props)
          : part.type === "swim" ? prepareSwimTrack(source, part, rig, placement, times,
            opening === action ? undefined : entered)
          : part.type === "immersed" ? prepareImmersedTrack(source, part, rig, placement, times,
            opening === action ? undefined : entered)
          : part.type === "brace" ? prepareBrace(source, part, rig, placement, entered, fixed)
          : part.type === "crawl" || part.type === "crawlDown" ? prepareCrawl(source, part, rig, placement, entered, times)
          : part.type === "tumble" && action.tumble ? prepareTumbleTrack(action.tumble, source, part, rig, placement, entered)
          : part.type === "answerForce" ? prepareAnswerForce(source, part, rig, placement, entered)
          : reaction ? prepareContactLean(source, part, actions, rig, placement, entered, sources)
          : part.type === "support" || part.type === "standUp" || part.type === "scoot" || part.type === "footwork" || foot
          ? prepareSupport(source, part, rig, placement, entered,
            previousTouches ? [...contacts, ...previousTouches] : contacts,
            part.type === "footPlant" && frozen ? (id, site) => frozen(id, site, row.entry) : fixed, props)
          : part.type === "climb" && action.ladder ? prepareLadderClimbTrack(action.ladder, rig, source, entered)
          : air && action.aerial ? prepareAerialTrack(action.aerial, rig, source, entered, fixed)
          : motionFailure("motion.action", "reference", part.type, "a placed operation clock",
            "The action did not retain its measured clock.");
        flying ||= air;
        if (!result.success) return { ...result, errors: result.errors.map((error) => ({
          performer: subject.id, act: row.program, instance, ...error,
          location: { subject: subject.id, act: row.program, filmTime: row.entry, ...error.location },
        })) };
        if ((travels || part.type === "climb" || ground || foot || air) &&
            (!bindFit("leftLeg") || !bindFit("rightLeg")))
          return motionFailure("motion.fit", "reference", row.action, "both articulated legs",
            "A moving stance needs two complete leg chains.");
        if (part.type === "climb" && (!bindFit("leftArm") || !bindFit("rightArm")))
          return motionFailure("motion.fit", "reference", row.action, "both articulated arms",
            "Climbing a ladder needs two complete arm chains.");
        const track = resumed ? clipSupport(result.value, row.interval.end) : result.value;
        for (const contact of track.contacts) contacts.push(contact);
        let final = track.at(close, true);
        if (goesOn) {
          // Two movements add up over limbs that stay where they are. A step or
          // a flight that is still under way has no such sum.
          const { limbs, joints: cutJoints } = track.at(row.interval.end, true);
          final = { ...final, joints: keepJoints(final.joints, cutJoints, goesOn) };
          if (air || chains.some((limb) => !limbs[limb] !== !final.limbs[limb] ||
              V.distance(limbs[limb]?.point ?? zero, final.limbs[limb]?.point ?? zero) > Film.FILM_SITE))
            return stops(part.type, "a redirected cut once the feet and hands that bear the body have come to stay",
              "The rest of this movement still has to set them down elsewhere.");
        }
        root = final.root;
        for (const joint of final.joints) joints.set(joint.bone, joint);
        // An interrupted stance enters the next action in the fitted pose.
        // The exact left sample still belongs to the support law.
        let pose: IAutoMoviePose = { skeleton: rig.skeleton.id, root: null, joints: [...joints.values()] };
        let bones = rig.resolve(pose);
        for (const limb of chains) {
          const goal = final.limbs[limb];
          if (!goal && part.type === "tumble") continue;
          if (!goal && (hanging || (drop && limb.endsWith("Arm")) || !track.contacts.some((c) => c.part === limb.replace("Leg", "Foot").replace("Arm", "Hand")))) continue;
          if (!bindFit(limb)) return motionFailure("motion.support", "reference", limb,
            "a complete support chain", "The bearing limb has no articulated carrier.");
          if (!goal) continue;
          const solved = fits.get(limb)!(root, pose, bones, goal, row.action);
          if (!solved.success) return { ...solved, value: null };
          pose = solved.value.pose;
          bones = solved.value.bones;
        }
        for (const joint of pose.joints) joints.set(joint.bone, joint);
        supports.push({ entered, row, close, track, exit: { root, joints: pose.joints, limbs: {},
          velocity: zero, angularVelocity: zero } });
        continue;
      }
      if (part.type === "limb") {
        const { limb, start, end, goal, on, alternatives } = part.props;
        const a = times.get(start), b = times.get(end);
        if (a === undefined || b === undefined || a > b)
          return motionFailure("motion.fit", "timing", row.action, "two ordered limb instants",
            "The limb goal window cannot be bound.");
        if (a > row.interval.end) continue;
        if (!bindFit(limb)) return motionFailure("motion.fit", "reference", limb,
          "an articulated joint chain", "This rig lacks the requested chain.");
        if (on || alternatives || goal.clear?.length || goal.supports?.length || goal.restsOwn?.length ||
            goal.freedom || goal.elbow || (goal.limits?.length && !goal.rotation))
          return motionFailure("motion.fit", "service", limb, "a supported world goal",
            "This fit needs a carrier, shared branch, clearance or contact solver.");
        holds.push({ limb, start: a, end: Math.min(row.interval.end, b), action: row.action,
          goal: goal.touch ? { ...goal, reach: "exact" } : goal });
        continue;
      }
      if (part.type === "contact") {
        const { start, end, ...contact } = part.props;
        const a = times.get(start), b = times.get(end);
        if (a === undefined || b === undefined || a > b)
          return motionFailure("motion.contact", "timing", row.action,
            "an ordered contact window", "Both contact endpoints must be declared in order.");
        if (a < row.interval.end) contacts.push({ ...contact, start: a, end: Math.min(row.interval.end, b),
          performer: subject.id, action: row.action, counterpart: null });
        continue;
      }
      const trunk = part.type === "trunkTurn" || part.type === "trunkLean" || part.type === "trunkCrouch" ||
        part.type === "add";
      const look = part.type === "lookAt" || part.type === "lookTilt";
      if ((look || trunk || (pending && part.type === "reachArm" &&
          (part.props.shape === "flat" || part.props.shape === "point" || part.props.shape === "fist")) ||
          (pending && part.type === "strike" && part.props.effector?.type === "hand" && part.props.effector.surface === "fist") ||
          part.type === "poseKeys" || part.type === "handSequence" || part.type === "handShape" ||
          part.type === "reachOpenPalmReturn") &&
          rig?.skeleton && rig.resolve) {
        if (part.type === "reachOpenPalmReturn") {
          if (!parts.some((item) => item.type === "entered" || item.type === "enteredStanding" ||
              item.type === "standingEntry" || item.type === "stand") || row.overlay !== null ||
              parts.some((item) => item.type === "poseKeys" || item.type === "ride" ||
                (item.type === "stand" && (item.props.sway || item.props.on))))
            return motionFailure("motion.palm", "service", row.action, "a stationary entered base",
              "A moving base needs a live palm solve.");
          if (!bindFit(`${part.props.side}Arm`)) return motionFailure("motion.palm", "reference", part.props.side,
            "a complete arm chain", "The reaching hand cannot be posed.");
        }
        // What the bodies carry has no place before they are settled.
        if (pending && part.type === "lookAt" && part.props.target.type === "site" && !part.props.target.along &&
            part.props.target.entity !== undefined && part.props.target.entity !== subject.id) {
          const { entity, site } = part.props.target;
          const opened = times.get(part.props.start) ?? row.entry;
          if (!observe?.(entity, site) &&
              !(part.props.track === "frozen" && frozen ? frozen(entity, site, opened) : fixed?.(entity, site))) {
            pending.add(part);
            continue;
          }
        }
        if (leans && part.type === "trunkLean" && part !== leans.first) continue;
        if (adds && part.type === "add" && part !== adds.first) continue;
        const hand = part.type === "poseKeys" ? undefined
          : leans && part === leans.first ? leans
          : adds && part === adds.first ? adds
          : look ? prepareLook(part, times, subject.id, placement, entered, rig, tracks,
            part.type === "lookAt" && part.props.track === "frozen" && frozen
              ? (id, site) => frozen(id, site, times.get(part.props.start) ?? row.entry) : fixed, observe,
            (name, filmSecond) => publish?.(row, { name, filmSecond }))
          : trunk ? prepareTrunk(part, times, placement, entered, rig)
          : part.type === "reachOpenPalmReturn" ? prepareOpenPalm(whole, part.props, placement, {
            skeleton: rig.skeleton.id, root: subject.motion?.pose.root ?? null, joints: entered,
          }, rig, prepareLimbFit(rig, `${part.props.side}Arm`)!)
          : prepareHandKeys(whole, part, placement, entered, rig.parents.keys());
        if (hand && !hand.success) {
          if (!look) return hand;
          const operand = parts.indexOf(part) - 1;
          return { ...hand, errors: hand.errors.map((error) => {
            if (operand < 0 || !error.segments.length) return error;
            const axis = `operands[${operand}].${error.segments.join(".")}`;
            return { ...error, performer: subject.id, act: row.program, instance, axis,
              segments: ["operands", operand, ...error.segments] };
          }) };
        }
        // A further pass of a loop enters where its first key stands, so its
        // keys start from that place with the first key's own frame taken out.
        const keys = part.type === "poseKeys"
          ? poseKeys(row, part.props, action.opening
            ? Rigid.prepareCompose(placement)(Rigid.prepareRelative(action.opening)({ position: zero, rotation: Q.identity() }))
            : placement, entered, rig.parents.keys()) : hand?.value;
        if (!keys) return motionFailure("motion.pose", "parameter", row.action,
          "ordered keys with an available frame and supports", "Could not bind the requested pose keys.");
        if (keys.start > row.interval.end) continue;
        // A movement that had not begun at the cut does not go on.
        if (resumed && keys.start === row.interval.end) continue;
        const stop = Math.min(close, keys.end);
        const final = leftBy({ keys, stop, ...interruption });
        if (final.frame) root = final.frame;
        let additive: Map<Bone, readonly [number, number, number]> | undefined;
        if (part.type === "add") {
          const entryMap = new Map(entered.map((joint) => [joint.bone, joint]));
          additive = new Map();
          for (const bone of keys.rates.keys()) {
            const initial = entryMap.get(bone);
            const rest = AutoMovieHumanoidRestFrame[bone];
            additive.set(bone, [
              initial?.flexion ?? rest?.flexion?.neutral ?? 0,
              initial?.abduction ?? rest?.abduction?.neutral ?? 0,
              initial?.twist ?? rest?.twist?.neutral ?? 0,
            ]);
          }
          for (const joint of final.joints) {
            const orig = additive.get(joint.bone);
            if (!orig) {
              joints.set(joint.bone, joint);
              continue;
            }
            const cur = joints.get(joint.bone);
            const rest = AutoMovieHumanoidRestFrame[joint.bone];
            joints.set(joint.bone, {
              bone: joint.bone,
              flexion: (cur?.flexion ?? rest?.flexion?.neutral ?? 0) + ((joint.flexion ?? orig[0]) - orig[0]),
              abduction: (cur?.abduction ?? rest?.abduction?.neutral ?? 0) + ((joint.abduction ?? orig[1]) - orig[1]),
              twist: (cur?.twist ?? rest?.twist?.neutral ?? 0) + ((joint.twist ?? orig[2]) - orig[2]),
            });
          }
        } else {
          for (const joint of final.joints) joints.set(joint.bone, joint);
        }
        const track: Track = { keys, stop, additive, ...interruption,
          fixedChannels: !additive && (part.type === "trunkTurn" || part.type === "poseKeys") };
        tracks.push(track);
        if (trunk && final.frame) trunks.push(track);
        continue;
      }
      return motionFailure("motion.action", "service", part.type, "a bound action law",
        `Action ${row.action} (${row.program}) for ${subject.id} has unsupported part "${part.type}".`,
        [subject.id, row.action, part.type]);
    }
    const under = supports.at(-1);
    if (rig?.skeleton && rig.resolve && under && trunks.length &&
        (under.row === row || row.interval.start < under.row.interval.end)) {
      // The support moves the root and holds the feet, and the trunk moves over it.
      const within = trunks.every(({ stop }) => stop <= under.close);
      for (const track of trunks) track.over = { entry: placement, within };
      if (within) {
        let laid: ITravelPose = under.exit;
        for (const track of trunks) laid = layTrunkOver(laid, placement, { frame: leftBy(track).frame! });
        for (const joint of under.exit.joints) if (LEGS.test(joint.bone)) joints.set(joint.bone, joint);
        let pose: IAutoMoviePose = { skeleton: rig.skeleton.id, root: null, joints: [...joints.values()] };
        let bones = rig.resolve(pose);
        const { limbs } = under.track.at(under.close, true);
        for (const limb of chains) {
          const goal = limbs[limb];
          if (!goal) continue;
          const solved = fits.get(limb)!(laid.root, pose, bones, goal, row.action);
          if (!solved.success) return { ...solved, value: null };
          pose = solved.value.pose;
          bones = solved.value.bones;
        }
        for (const joint of pose.joints) joints.set(joint.bone, joint);
        root = laid.root;
        under.exit = { ...laid, joints: pose.joints };
      }
    }
    // The wrist of a reach goes on where the reach is bound.
    const waiting = resumed ? parts.find((part) => part.type !== "reachArm" && pending?.has(part)) : undefined;
    if (waiting) return stops(waiting.type, "a redirected movement of joints or a reach of an arm",
      "The rest of this movement is bound to something else and cannot go on beneath the next action.");
    if (carry && enters && (resumed || carry.seconds !== null)) cuts.push({ time: row.interval.end, ...carry,
      ...(resumed && { rest: { end: close, tracks: tracks.length, supports: supports.length } }) });
    if (row.overlay === null && row.interval.start < row.interval.end) {
      previousStart = firstContact;
      previousEnd = contacts.length;
      previousStop = row.interval.end;
      previousTouches = touchdowns;
    }
  }
  const bound = bind(subject, rig, tracks, contacts, supports, holds, fits, warnings, cuts);
  return { success: true, value: carried ? { ...bound, animated: true, groupMotion: null } : bound };
}

/** The joints of a movement at its end, but for those that a cut keeps as they were. */
function keepJoints<J extends IAutoMovieJointPose>(ends: readonly J[], kept: readonly J[], goesOn: (bone: Bone) => boolean): J[] {
  return ends.map((joint) => goesOn(joint.bone) ? joint : kept.find(({ bone }) => bone === joint.bone) ?? joint);
}

/** What a track leaves to the action after it. */
function leftBy({ keys, stop, cut, goesOn }: Pick<Track, "keys" | "stop" | "cut" | "goesOn">): ReturnType<Keys["read"]> {
  const end = keys.read(stop, true);
  return cut === undefined || !goesOn || cut >= stop ? end
    : { ...end, joints: keepJoints(end.joints, keys.read(cut, true).joints, goesOn) };
}

/** Leave the contacts of a support to the action that made them, up to its cut. */
function clipSupport(track: ISupportTrack, cut: number): ISupportTrack {
  const clipped = new Map(track.contacts.flatMap((contact) => contact.start >= cut ? []
    : [[contact, contact.end <= cut ? contact : { ...contact, end: cut }] as const]));
  return { ...track, contacts: [...clipped.values()], footfalls: track.footfalls.filter(({ filmSecond }) => filmSecond < cut),
    ...(track.terms && { terms: new Map([...track.terms].flatMap(([contact, terms]) => {
      const kept = clipped.get(contact);
      return kept ? [[kept, terms] as const] : [];
    })) }) };
}

function bind(
  subject: Reader.ISubject,
  rig: IRig | undefined,
  tracks: readonly Track[],
  contacts: readonly Reader.IContact[],
  supports: readonly Support[],
  holds: readonly Hold[],
  fits: ReadonlyMap<AutoMovieHumanLimb, Fit>,
  warnings: readonly Motion.IPlacedError[],
  cuts: readonly Cut[],
) {
  const times = new Set<number>();
  const rates = new Map<Bone, number>();
  let speed = 0, spin = 0;
  let continuous = !holds.length && !supports.length && !cuts.length;
  const footfalls = supports.flatMap(({ track }) => track.footfalls);
  // Direct pose curves always write their complete channel list. Once their
  // entry has been bound, a later identical write replaces all earlier ones.
  // Keep insertion order observable in the public joint array.
  let replaces = tracks.length > 1 && !tracks.some((track) => track.additive);
  let opening: ReturnType<Keys["read"]> | undefined;
  for (const { keys, stop, fixedChannels } of tracks) {
    const first = keys.read(keys.start, false);
    if (replaces) {
      opening ??= first;
      const basis = opening;
      replaces = !!fixedChannels && !!first.frame === !!basis.frame &&
        first.joints.length === basis.joints.length &&
        first.joints.every((joint, i) => joint.bone === basis.joints[i]!.bone);
    }
    if (!keys.directTurn() || stop !== keys.end || keys.start !== tracks[0]!.keys.start ||
        (first.frame && !keys.relative && (first.frame.position.x !== subject.root.position.x ||
          first.frame.position.y !== subject.root.position.y || first.frame.position.z !== subject.root.position.z ||
          first.frame.rotation.x !== subject.root.rotation.x || first.frame.rotation.y !== subject.root.rotation.y ||
          first.frame.rotation.z !== subject.root.rotation.z || first.frame.rotation.w !== subject.root.rotation.w)))
      continuous = false;
    if (first.frame && keys.relative && !keys.neutral) continuous = false;
    for (const joint of first.joints) {
      const entry = subject.motion?.pose.joints.find((item) => item.bone === joint.bone);
      if (joint.flexion !== (entry?.flexion ?? 0) || joint.abduction !== (entry?.abduction ?? 0) ||
          joint.twist !== (entry?.twist ?? 0)) continuous = false;
    }
    times.add(stop);
    for (const time of keys.times) if (time <= stop) times.add(time);
    speed += keys.speed;
    spin += keys.spin;
    for (const [bone, rate] of keys.rates) rates.set(bone, (rates.get(bone) ?? 0) + rate);
  }
  function startOf(track: Track): number { return track.keys.start; }
  // Parts can start out of declaration order. Keep their write order even
  // when they overlap. Only a support's entered pose replaces the prefix.
  const ordered = tracks.every(({ keys }, i) => !i || tracks[i - 1]!.keys.start <= keys.start);
  /**
   * What the actions state at an instant, before a cut carries anything over and before a limb is fitted.
   *
   * @param alone Reads the actions up to an interrupted one, as if nothing had cut it.
   */
  function stated(second: number, left: boolean, alone?: Rest) {
    let pose: ReturnType<Keys["read"]> | undefined;
    const joints = new Map<Bone, IAutoMovieJointPose>();
    const support = supports[Math.min(alone?.supports ?? Infinity, enteredCount(supports, (s) => s.row.interval.start, second, left)) - 1];
    const since = support?.row.interval.start ?? -Infinity;
    const leaves = (alone ? support?.close : support?.row.interval.end) ?? Infinity;
    const gone = second > leaves || (second === leaves && !left);
    let supported = support && (gone ? support.exit : support.track.at(second, left));
    if (support && supported) {
      for (const joint of support.entered) joints.set(joint.bone, joint);
      for (const joint of supported.joints) joints.set(joint.bone, joint);
    }
    const limit = Math.min(alone?.tracks ?? Infinity, ordered ? enteredCount(tracks, startOf, second, left) : tracks.length);
    const first = ordered && replaces && limit ? limit - 1
      : ordered && support ? enteredCount(tracks, startOf, since, true) : 0;
    const additiveErrors: IAutoMovieCompilerFinding[] = [];
    for (let i = first; i < limit; ++i) {
      const { keys, stop, cut, over, additive } = tracks[i]!;
      if (keys.start < since || (!ordered && (second < keys.start || (second === keys.start && left)))) continue;
      const interrupted = !alone && cut !== undefined && (second > cut || (second === cut && !left));
      const ended = interrupted || second > stop || (second === stop && !left);
      const sample = interrupted ? leftBy(tracks[i]!) : ended ? keys.read(stop, cut !== undefined) : keys.read(second, left);
      // What it left behind is in the exit of its support.
      const borne = !!over && !!supported && (!gone || over.within);
      if (borne && !gone && sample.frame) {
        // The support owns the travel of the hips and the targets of the feet. The legs are fitted below.
        supported = layTrunkOver(supported!, over.entry, { frame: sample.frame,
          ...(!ended && { velocity: sample.velocity, angularVelocity: sample.angularVelocity }) });
      } else if (!borne && sample.frame) {
        pose = ended
          ? { ...sample, velocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 } } : sample;
      }
      if (additive) {
        for (const joint of sample.joints) {
          const orig = additive.get(joint.bone);
          if (!orig) {
            joints.set(joint.bone, joint);
            continue;
          }
          const cur = joints.get(joint.bone) ?? subject.motion?.pose.joints.find((item) => item.bone === joint.bone);
          const rest = AutoMovieHumanoidRestFrame[joint.bone];
          const blended: IAutoMovieJointPose = {
            bone: joint.bone,
            flexion: (cur?.flexion ?? rest?.flexion?.neutral ?? 0) + ((joint.flexion ?? orig[0]) - orig[0]),
            abduction: (cur?.abduction ?? rest?.abduction?.neutral ?? 0) + ((joint.abduction ?? orig[1]) - orig[1]),
            twist: (cur?.twist ?? rest?.twist?.neutral ?? 0) + ((joint.twist ?? orig[2]) - orig[2]),
          };
          const limits = rangeOf(joint.bone);
          if (limits) {
            for (const axis of AXES) {
              const value = blended[axis]!;
              const bound = limits[axis];
              const inRange = bound ? value >= bound.min && value <= bound.max : value === 0;
              if (!inRange)
                additiveErrors.push(...motionFailure("motion.trunk", "range", joint.bone,
                  "an additive joint angle within clinical range",
                  "The live additive blend exceeds the joint's clinical range.", [joint.bone, axis]).errors.map((e) => ({
                    ...e, location: { subject: subject.id, filmTime: second },
                  })));
            }
          }
          joints.set(joint.bone, blended);
        }
      } else {
        for (const joint of sample.joints)
          if (!borne || !LEGS.test(joint.bone)) joints.set(joint.bone, joint);
      }
    }
    return { pose, joints, support, supported, additiveErrors };
  }
  function rangeOf(bone: Bone) {
    return rig?.skeleton?.bones.find((row) => row.bone === bone)?.constraint ?? (rig?.human ? Rom[bone] : undefined);
  }
  function anglesOf(bone: Bone, joint: IAutoMovieJointPose | undefined): readonly number[] {
    const known = joint ?? subject.motion?.pose.joints.find((item) => item.bone === bone);
    const rest = AutoMovieHumanoidRestFrame[bone];
    return AXES.map((axis) => known?.[axis] ?? rest?.[axis]?.neutral ?? 0);
  }
  const carries = cuts.map(({ time, seconds, keep, rest }) => {
    if (seconds === null) return { time, read: prepareCutRemainder({ time, end: rest!.end, step: STEP, carries: carriedParts(keep, []), source(second) {
      const { pose, joints, supported } = stated(second, false, rest);
      return { root: pose?.frame ?? supported?.root ?? subject.root,
        joints: new Map([...joints].map(([bone, joint]) => [bone, anglesOf(bone, joint)])) };
    } }) };
    const states = [stated(time - STEP, false), stated(time, true), stated(time, false), stated(time + STEP, false)] as const;
    const bones = new Set(states.flatMap(({ joints }) => [...joints.keys()]));
    const [before, from, to, after] = states.map(({ pose, joints, supported }): ICutCarry.IPose => ({
      root: pose?.frame ?? supported?.root ?? subject.root,
      joints: new Map([...bones].map((bone) => [bone, anglesOf(bone, joints.get(bone))])),
    })) as [ICutCarry.IPose, ICutCarry.IPose, ICutCarry.IPose, ICutCarry.IPose];
    const { limbs } = states[2].supported ?? { limbs: {} as ITravelPose["limbs"] };
    const resting = chains.filter((limb) => !limbs[limb] && contacts.some(({ part, start, end }) =>
      start <= time && time < end && part === limb.replace("Leg", "Foot").replace("Arm", "Hand")));
    return { time, read: prepareCutCarry({ source: [before, from], target: [to, after], step: STEP, seconds,
      carries: carriedParts(keep, resting) }) };
  });
  function at(second: number, left: boolean, gaze?: Keys, projection?: IRig["resolve"] | null) {
    const state = stated(second, left);
    const { joints, support, additiveErrors } = state;
    let { pose, supported } = state;
    for (const { time, read } of carries) {
      if (second < time || (second === time && left)) continue;
      const carried = read(second - time);
      if (!carried) continue;
      for (const [bone, offsets] of carried.joints) {
        const range = rangeOf(bone);
        const [flexion, abduction, twist] = anglesOf(bone, joints.get(bone)).map((angle, i) => {
          const limits = range?.[AXES[i]!];
          // A joint stops at its range. An angle that is outside already goes no further.
          return !range ? angle + offsets[i]! : !limits ? angle
            : Math.min(Math.max(limits.max, angle), Math.max(Math.min(limits.min, angle), angle + offsets[i]!));
        }) as [number, number, number];
        joints.set(bone, { bone, flexion, abduction, twist });
      }
      if (!carried.root) continue;
      if (supported && !pose) {
        const { frame, velocity, angularVelocity } = layCutRoot({ frame: supported.root,
          velocity: supported.velocity, angularVelocity: supported.angularVelocity }, carried.root);
        supported = { ...supported, root: frame, velocity, angularVelocity };
      } else pose = { joints: [], ...layCutRoot({ frame: pose?.frame ?? subject.root,
        velocity: pose?.velocity ?? zero, angularVelocity: pose?.angularVelocity ?? zero }, carried.root) };
    }
    const route = pose ? undefined : supported;
    if (gaze) for (const joint of gaze.read(second, left).joints) joints.set(joint.bone, joint);
    let motion = subject.motion;
    let bones = subject.bones;
    if ((joints.size || pose) && rig?.skeleton && rig.resolve) {
      const initial = subject.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
      const updated = { ...initial, joints: [
        ...initial.joints.filter(({ bone }) => !joints.has(bone)), ...joints.values(),
      ] };
      motion = { expression: subject.motion?.expression ?? null, pose: updated };
      if (joints.size) {
        // A look needs the underlying joint angles. Only material targets
        // and active limb fits also require forward kinematics here.
        const resolve = projection === undefined || (route && fits.size) || holds.length
          ? rig.resolve : projection;
        bones = resolve ? resolve(updated) : null;
      }
    }
    const limbs: Reader.ILimb[] = [];
    const errors: IAutoMovieCompilerFinding[] = [...additiveErrors];
    function apply(action: string, limb: AutoMovieHumanLimb, goal: Goal) {
      if (!bones || !rig?.skeleton) return;
      const base = motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
      const result = fits.get(limb)!(route?.root ?? pose?.frame ?? subject.root, base, bones, goal, action);
      if (!result.success) errors.push(...result.errors.map((error) => ({ ...error,
        location: { subject: subject.id, filmTime: second } })));
      if (!result.value) return;
      limbs.push(result.value.observation);
      bones = result.value.bones;
      motion = { pose: result.value.pose, expression: motion?.expression ?? null };
    }
    if (route && support) for (const limb of chains) {
      const goal = route.limbs[limb];
      if (!goal) continue;
      if (fits.has(limb)) apply(support.row.action, limb, goal);
      else errors.push(...motionFailure("motion.support", "reference", limb, "a retained limb chain",
        "No joint solver was prepared for the moving support.").errors);
    }
    for (const hold of holds) if ((hold.start < second || (hold.start === second && !left)) &&
        (second < hold.end || (second === hold.end && left) || (hold.start === hold.end && second === hold.start)))
      apply(hold.action, hold.limb, hold.goal);
    return { pose, bones, motion, route, limbs, errors };
  }
  const airborne = supports.flatMap(({ row, track }) => (track.airborne ?? [])
    .filter(({ start }) => start < row.interval.end)
    .map(({ start, end }) => ({ start, end: Math.min(end, row.interval.end) })));
  /** What the laws say about the bearings, beside the contacts. */
  const bearings: IBodySupports = {
    terms: supports.flatMap(({ track }) => [...track.terms ?? []].map(([contact, terms]) => ({ contact, terms }))),
    pins: supports.flatMap(({ row, track }) => (track.pins ?? []).filter(({ start }) => start < row.interval.end)
      .map((pin) => pin.end <= row.interval.end ? pin : { ...pin, end: row.interval.end })),
    unbalanced: supports.flatMap(({ row, track }) => (track.unbalanced ?? []).filter(({ start }) => start < row.interval.end)
      .map(({ start, end }) => ({ start, end: Math.min(end, row.interval.end) }))),
    loads: [],
  };
  const motion = { times: [...times].sort((a, b) => a - b), speed, spin, joints: rates };
  return { at, contacts, bearings, footfalls, airborne, warnings,
    limbed: supports.length + holds.length > 0, animated: supports.length + tracks.length + holds.length > 0,
    groupMotion: continuous ? motion : null };
}
