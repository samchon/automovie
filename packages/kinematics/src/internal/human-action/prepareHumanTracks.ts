import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as RomOps,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanoidRestFrame,
  AutoMovieHumanDefaultHumanoidRom as Rom,
} from "@automovie/human";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { prepareAerialTrack } from "../human-aerial/prepareAerialTrack";
import { isBar } from "../human-bar/isBar";
import { prepareBar } from "../human-bar/prepareBar";
import { prepareBrace } from "../human-bracing/prepareBrace";
import { prepareLadderClimbTrack } from "../human-climb/prepareLadderClimbTrack";
import { isDirectDescent } from "../human-floor/isDirectDescent";
import { prepareCrawl } from "../human-floor/prepareCrawl";
import { prepareFloorRoute } from "../human-floor/prepareFloorRoute";
import { prepareLieDown } from "../human-floor/prepareLieDown";
import { prepareLieOn } from "../human-floor/prepareLieOn";
import { prepareFollow } from "../human-follow/prepareFollow";
import { prepareAnswerForce } from "../human-force/prepareAnswerForce";
import { contactHands } from "../human-hand/contactHands";
import { digitChains } from "../human-hand/digitChains";
import { handPreset } from "../human-hand/handPreset";
import { prepareHandKeys } from "../human-hand/prepareHandKeys";
import { prepareHanging } from "../human-hanging/prepareHanging";
import { prepareHangingRelease } from "../human-hanging/prepareHangingRelease";
import { isMount } from "../human-mount/isMount";
import { prepareClimbTrack } from "../human-step-climb/prepareClimbTrack";
import { prepareStepTrack } from "../human-step-over/prepareStepTrack";
import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { prepareSupport } from "../human-support/prepareSupport";
import { prepareImmersedTrack } from "../human-swim/prepareImmersedTrack";
import { prepareSwimTrack } from "../human-swim/prepareSwimTrack";
import type { ITravelEntry } from "../human-travel/ITravelEntry";
import type { ITravelPose } from "../human-travel/ITravelPose";
import type { ITravelTrack } from "../human-travel/ITravelTrack";
import { prepareTravelTrack } from "../human-travel/prepareTravelTrack";
import { travelFilmTime } from "../human-travel/travelFilmTime";
import { prepareLongRoll } from "../human-tumble/prepareLongRoll";
import { prepareTumbleTrack } from "../human-tumble/prepareTumbleTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { enteredCount } from "./enteredCount";
import { enteredSupports } from "./enteredSupports";
import { isHanging } from "./isHanging";
import { poseKeys } from "./poseKeys";
import { prepareAddSequence } from "./prepareAddSequence";
import { prepareContactLean } from "./prepareContactLean";
import { prepareGripLowering } from "./prepareGripLowering";
import { prepareLeanSequence } from "./prepareLeanSequence";
import { prepareLimbFit } from "./prepareLimbFit";
import { prepareLook } from "./prepareLook";
import { prepareOpenPalm } from "./prepareOpenPalm";
import { prepareReachLean } from "./prepareReachLean";
import { prepareTrunk } from "./prepareTrunk";

type Keys = Omit<NonNullable<ReturnType<typeof poseKeys>>, "jointRates">;
type Track = {
  keys: Keys;
  stop: number;
  pivot?: Reader.ISubject["root"];
  fixedChannels?: boolean;
  additive?: ReadonlyMap<Bone, readonly [number, number, number]>;
};

type Support = { entered: readonly IAutoMovieJointPose[]; row: Reader.IAction; track: ISupportTrack; exit: ITravelPose };
const chains = ["leftLeg", "rightLeg", "leftArm", "rightArm"] as const;
const zero = { x: 0, y: 0, z: 0 };
export function prepareHumanTracks(
  subject: Reader.ISubject,
  rig: IRig | undefined,
  actions: readonly IHumanAction[],
  pending?: Set<IHumanAction.Part>,
  station?: (
    id: string,
    site: string | undefined,
    until: number,
    from?: number,
  ) => ReturnType<NonNullable<Parameters<typeof prepareSupport>[6]>>,
  frozen?: typeof station,
  props?: IRetainedProps,
  observe?: Parameters<typeof prepareLook>[8],
  sources?: ReadonlyMap<string, Reader.ISubject>,
  publish?: (row: Reader.IAction, instant: Reader.IAnchor) => void,
): IAutoMovieResult<ReturnType<typeof bind>, IAutoMovieCompilerFinding, null> {
  const tracks: Track[] = [];
  const contacts: Reader.IContact[] = [];
  const walk: Walk[] = [];
  const holds: Hold[] = [];
  const supports: Support[] = [];
  const warnings: Motion.IPlacedError[] = [];
  const programCounts = new Map<string, number>();
  const fits = new Map<AutoMovieHumanLimb, Fit>();
  function bindFit(limb: AutoMovieHumanLimb): boolean {
    if (fits.has(limb)) return true;
    const solve = rig && prepareLimbFit(rig, limb);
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
  const joints = new Map(
    subject.motion?.pose.joints.map((joint) => [joint.bone, joint]),
  );
  for (const action of ordered) {
    const { row, parts, travel, travelOffset = 0 } = action;
    const instance = (programCounts.get(row.program) ?? 0) + 1;
    programCounts.set(row.program, instance);
    const times = new Map(
      row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
    );
    const entered = [...joints.values()];
    const placement = root;
    const fixed = station &&
      ((id: string, site?: string) => station(id, site, row.interval.end, row.interval.start));
    const firstContact = contacts.length;
    let touchdowns: Reader.IContact[] | undefined;
    let flying = false;
    const leans = rig && parts.length > 1 && parts.some((part) => part.type === "trunkLean")
      ? prepareLeanSequence(parts, times, placement, entered, rig)
      : undefined;
    if (leans && !leans.success) return leans;
    const adds = rig && parts.length > 1 && parts.some((part) => part.type === "add")
      ? prepareAddSequence(parts, times, placement, entered, rig)
      : undefined;
    if (adds && !adds.success) return adds;
    const assistance = pending && rig && (prepareReachLean(action, rig, placement, entered, fixed, frozen, props) ??
      prepareGripLowering(action, rig, placement, entered, frozen ?? ((
        id,
        site,
      ) => fixed?.(id, site)), props));
    for (const part of assistance ? [assistance, ...parts] : parts) {
      if (part.type === "lie" && row.entryBase === "lying" &&
          parts.some((p) => p.type === "tumble" && p.props.axis === "long")) continue;
      if (
        part.type === "cue" ||
        (part.type === "intercept" &&
        action.intercept)
      )
        continue;
      if (pending && (part.type === "drive" ||
        part.type === "keepClear"))
        continue;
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
            part.type === "moveHeld" || (part.type === "claim" &&
              part.props.role === "grip")) continue;
        if (part.type === "handSequence" && part.props.prop !== undefined)
          pending.add(part);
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
        if ((part.type === "footPlant" &&
          parts.some((p) => p.type === "ride")) || part.type === "bearingBear" ||
            part.type === "strike" || part.type === "reachStrike" || part.type === "offerLimb" || part.type === "custodyTool" ||
            part.type === "typing" || part.type === "voice" || part.type === "pressSites" || part.type === "drawAcross" ||
            part.type === "gripDrive" || part.type === "gripDriveTool" || part.type === "reachFace" ||
            part.type === "handClose" || part.type === "handDriveHeld" || part.type === "traceAlong" ||
            ((part.type === "handShape" ||
              part.type === "handSequence") &&
              digits.has(part.props.side)) ||
            part.type === "aim" || part.type === "of" || part.type === "reachArm" || part.type === "meetingLink" ||
            part.type === "reachPoint" || part.type === "traceSwipe" ||
            (part.type === "limb" &&
              (part.props.on ||
              part.props.alternatives))) {
          pending.add(part);
          if (!fistStrike && part.type !== "reachPoint" && part.type !== "traceSwipe" && (part.type !== "reachArm" || (part.props.shape !== "flat" && part.props.shape !== "point" &&
              part.props.shape !== "fist"))) continue;
        }
      }
      const base = part.type === "stand" && !part.props.on && !part.props.side
        ? { type: "enteredStanding", props: {} } as const
        : part;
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
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: QUIET_SWAY_MAXIMUM,
            unit: "m",
          },
          expected: `a quiet-stance sway at most ${QUIET_SWAY_MAXIMUM} m`,
          reason: "the standing sway is large for quiet stance",
          fix: "use quiet-stance sway or author a deliberate weight shift",
          location: {
            subject: subject.id,
            filmTime: row.entry,
            point: { ...placement.position },
          },
        });
      }
      if (
        base.type === "entered" ||
        base.type === "enteredStanding" ||
        base.type === "standingEntry"
      ) {
        const required = "require" in base.props
          ? base.props.require
          : undefined;
        if ((base.type !== "entered" && row.entryBase !== "standing") ||
            (required?.base && (!row.entryBase || (typeof required.base === "string"
              ? required.base !== row.entryBase : !required.base.includes(row.entryBase)))))
          return motionFailure("motion.entry", "parameter", subject.id,
            "a compatible base", "The previous action left a different support state.");
        if (pending || (!required?.partner?.length && !required?.free?.length && !required?.held?.length &&
            !required?.bearing?.length && !required?.hoist)) {
          const incoming = contacts.slice(previousStart, previousEnd);
          if (previousTouches) incoming.push(...previousTouches);
          const entry = enteredSupports(
            action,
            base,
            incoming,
            fixed,
            opening === action && rig && subject.bones
              ? { rig, root: placement, bones: subject.bones }
              : undefined,
            previousStop,
          );
          if (!entry.success) return entry;
          for (const contact of entry.value) {
            if (contact.start === contact.end)
              (touchdowns ??= []).push(contact);
            else contacts.push(contact);
          }
          continue;
        }
      }
      if (part.type === "follow" && rig) {
        const result = prepareFollow(
          action,
          part,
          rig,
          placement,
          entered,
          tracks,
        );
        if (!result.success) return result;
        const stop = Math.min(result.value.end, row.interval.end);
        for (const joint of result.value.read(stop, true).joints)
          joints.set(joint.bone, joint);
        tracks.push({ keys: result.value, stop });
        continue;
      }
      const air = part.type === "flight" || part.type === "flightTakeoff" ||
        part.type === "flightFall" || part.type === "flightLand" ||
        (part.type === "glide" &&
          part.props.on.type === "body" &&
          !!action.aerial?.slide);
      if ((air || part.type === "immersed") && flying) continue;
      const foot = part.type === "reachLeg" || part.type === "footBounce" || part.type === "footPlant" ||
        part.type === "footSlide" || part.type === "stepShuffle" || part.type === "stepLunge";
      const reaction = part.type === "trunkLean" &&
        part.props.toward?.type === "target" &&
        part.props.share === "hips";
      const ground = part.type === "brace" || part.type === "crawlDown" || part.type === "crawl" ||
        part.type === "lieDown" || part.type === "lieOn" || part.type === "standUp" || part.type === "scoot" ||
        part.type === "answerForce" || reaction;
      if ((part.type === "support" || part.type === "footwork" || part.type === "tumble" || part.type === "swim" || part.type === "immersed" || foot || ground ||
          part.type === "stepOver" || part.type === "stepClimb" || part.type === "climb" || air) &&
          rig?.skeleton && rig.resolve) {
        if ((part.type === "stepOver" ||
          part.type === "stepClimb") && (subject.clinical || subject.motion?.pose.root ||
            entered.some(({ bone }) => /Leg|Foot|Toes/.test(bone) || bone === "hips")))
          return motionFailure("motion." + part.type, "base", row.action, "a measured standing pose",
            "The crossing must start in the standing stance.");
        const hanging = isHanging(part);
        const drop = air &&
          row.entryBase === "hanging" &&
          parts.some((p) => p.type === "flightFall");
        const result = hanging && part.type === "support"
          ? prepareHanging(action, part, rig, placement, entered, contacts, fixed)
          : part.type === "support" && isBar(action, part)
            ? prepareBar(action, part, rig, placement, entered, contacts, fixed)
          : drop ? prepareHangingRelease(action, rig, placement, entered, contacts, fixed)
          : (part.type === "lieDown" && row.entryBase === "lying") ||
            (part.type === "tumble" && part.props.axis === "long")
            ? prepareLongRoll(action, part, rig, placement, entered)
          : part.type === "lieDown" ? isDirectDescent(row.entryBase, part.props)
            ? prepareLieDown(action, part, rig, placement, entered)
            : prepareFloorRoute(action, part, rig, placement, entered,
              previousTouches ? [...contacts, ...previousTouches] : contacts)
          : part.type === "lieOn" ? prepareLieOn(action, part, rig, supports.at(-1), props)
          : part.type === "swim" ? prepareSwimTrack(action, part, rig, placement, times,
            opening === action ? undefined : entered)
          : part.type === "immersed" ? prepareImmersedTrack(action, part, rig, placement, times,
            opening === action ? undefined : entered)
          : part.type === "brace" ? prepareBrace(action, part, rig, placement, entered, fixed)
          : part.type === "crawl" || part.type === "crawlDown" ? prepareCrawl(action, part, rig, placement, entered, times)
          : part.type === "tumble" && action.tumble ? prepareTumbleTrack(action.tumble, action, part, rig, placement, entered)
          : part.type === "answerForce" ? prepareAnswerForce(action, part, rig, placement, entered)
          : reaction ? prepareContactLean(action, part, actions, rig, placement, entered, sources)
          : part.type === "support" || part.type === "standUp" || part.type === "scoot" || part.type === "footwork" || foot
          ? prepareSupport(action, part, rig, placement, entered,
            previousTouches ? [...contacts, ...previousTouches] : contacts,
            part.type === "footPlant" && frozen ? (id, site) => frozen(id, site, row.entry) : fixed, props)
          : part.type === "stepClimb" && action.climb ? prepareClimbTrack(action.climb, rig, action)
          : part.type === "climb" && action.ladder ? prepareLadderClimbTrack(action.ladder, rig, action, entered)
          : part.type === "stepOver" && action.step ? prepareStepTrack(action.step, rig, action)
          : air && action.aerial ? prepareAerialTrack(action.aerial, rig, action, entered, fixed)
          : motionFailure("motion.action", "reference", part.type, "a placed operation clock",
            "The action did not retain its measured clock.");
        flying ||= air;
        if (!result.success) return { ...result, errors: result.errors.map((
          error,
        ) => ({
          performer: subject.id, act: row.program, instance, ...error,
          location: { subject: subject.id, act: row.program, filmTime: row.entry, ...error.location },
        })) };
        if ((part.type === "stepOver" ||
          part.type === "stepClimb" ||
          part.type === "climb" ||
          ground ||
          foot ||
          air) &&
            (!bindFit("leftLeg") || !bindFit("rightLeg")))
          return motionFailure("motion.fit", "reference", row.action, "both articulated legs",
            "A moving stance needs two complete leg chains.");
        if (
          part.type === "climb" &&
          (!bindFit("leftArm") ||
          !bindFit("rightArm"))
        )
          return motionFailure("motion.fit", "reference", row.action, "both articulated arms",
            "Climbing a ladder needs two complete arm chains.");
        const track = result.value;
        for (const contact of track.contacts) contacts.push(contact);
        const final = track.at(row.interval.end, true);
        root = final.root;
        for (const joint of final.joints) joints.set(joint.bone, joint);
        // An interrupted stance enters the next action in the fitted pose.
        // The exact left sample still belongs to the support law.
        let pose: IAutoMoviePose = {
          skeleton: rig.skeleton.id,
          root: null,
          joints: [...joints.values()],
        };
        let bones = rig.resolve(pose);
        for (const limb of chains) {
          const goal = final.limbs[limb];
          if (!goal && part.type === "tumble") continue;
          if (
            !goal &&
            (hanging ||
            (drop &&
            limb.endsWith("Arm")) ||
            !track.contacts.some((
            c,
          ) => c.part === limb.replace("Leg", "Foot").replace("Arm", "Hand")))
          )
            continue;
          if (!bindFit(limb)) return motionFailure("motion.support", "reference", limb,
            "a complete support chain", "The bearing limb has no articulated carrier.");
          if (!goal) continue;
          const solved = fits.get(limb)!(root, pose, bones, goal, row.action);
          if (!solved.success) return { ...solved, value: null };
          pose = solved.value.pose;
          bones = solved.value.bones;
        }
        for (const joint of pose.joints) joints.set(joint.bone, joint);
        supports.push({
          entered,
          row,
          track,
          exit: {
            root,
            joints: pose.joints,
            limbs: {},
            velocity: zero,
            angularVelocity: zero,
          },
        });
        continue;
      }
      if (part.type === "travel" && travel && rig) {
        const neutralLegs = !entered.some((joint) => {
          if (!/Leg|Foot|Toes/.test(joint.bone) && joint.bone !== "hips")
            return false;
          const basis = AutoMovieHumanoidRestFrame[joint.bone];
          // Rest recovered by FK/IK can differ by roundoff. Compare
          // the axis dot product against identity at machine precision.
          return (["flexion", "abduction", "twist"] as const).some((axis) => {
            const value = joint[axis], neutral = basis?.[axis]?.neutral ?? 0;
            return value !== null && value !== neutral &&
              (Math.abs(value - neutral) >= 180 || Math.cos((value - neutral) * Q.DEG2RAD) !== 1);
          });
        });
        const alignedRoot = V.distance(placement.position, travel.entry.position) <= Film.FILM_REFINEMENT &&
          Q.angle(placement.rotation, travel.entry.rotation) <= Film.FILM_REFINEMENT_ANGLE;
        let entryPose: ITravelEntry | undefined;
        if (
          subject.clinical ||
          subject.motion?.pose.root ||
          !bindFit("leftLeg") ||
          !bindFit("rightLeg")
        )
          return motionFailure("motion.travel", "base", row.action, "two standing legs",
            "The step plan requires the measured standing pose.");
        if (!neutralLegs || !alignedRoot) {
          if ((row.entryBase !== "standing" &&
            row.entryBase !== "leaning") || !rig.skeleton || !rig.resolve ||
              V.horizontalDistance(placement.position, travel.entry.position) > 0.5)
            return motionFailure("motion.travel", "base", row.action, "two standing legs",
              "The step plan requires the measured standing pose.");
          const restBones = rig.resolve({
            skeleton: rig.skeleton.id,
            root: null,
            joints: [],
          });
          const enteredBones = rig.resolve({
            skeleton: rig.skeleton.id,
            root: null,
            joints: entered,
          });
          const toWorld = Rigid.prepareCompose(placement);
          const leftRest = restBones[Index.leftFoot]?.worldPosition;
          const rightRest = restBones[Index.rightFoot]?.worldPosition;
          const leftCur = enteredBones[Index.leftFoot];
          const rightCur = enteredBones[Index.rightFoot];
          if (!leftRest || !rightRest || !leftCur || !rightCur)
            return motionFailure("motion.travel", "base", row.action, "two standing legs",
              "The step plan requires the measured standing pose.");
          const leftWorld = toWorld(Rigid.bone(leftCur));
          const rightWorld = toWorld(Rigid.bone(rightCur));
          const leftSoleY = leftWorld.position.y - leftRest.y;
          const rightSoleY = rightWorld.position.y - rightRest.y;
          if (Math.abs(leftSoleY - travel.entry.position.y) > FOOT_BEARING ||
              Math.abs(rightSoleY - travel.entry.position.y) > FOOT_BEARING)
            return motionFailure("motion.travel", "base", row.action, "two standing legs",
              "The step plan requires the measured standing pose.");
          entryPose = {
            root: placement,
            ankles: { left: leftWorld, right: rightWorld },
            joints: entered,
          };
        }
        const track = prepareTravelTrack(travel, rig, entryPose);
        if (!track.success) return track;
        const origin = row.entry + travelOffset;
        const film = (time: number, fraction?: readonly [number, number]) =>
          travelFilmTime(origin, travel.seconds, time, fraction);
        const start = origin;
        if (start >= row.interval.end) continue;
        const stop = Math.min(film(travel.seconds), row.interval.end);
        const knots = new Map<number, number>([[start, 0]]);
        const plants = { left: row.interval.start, right: row.interval.start };
        const plantHeight = {
          left: travel.entry.position.y,
          right: travel.entry.position.y,
        };
        const flights: { start: number; end: number }[] = [];
        const pivotBall = !!(travel.heels || travel.pelvisDrop);
        function plant(side: "left" | "right", until: number): void {
          const end = Math.min(row.interval.end, until);
          if (
            plants[side] > end ||
            (plants[side] === end &&
            end !== row.interval.end)
          )
            return;
          const onBall = pivotBall && plants[side] > start;
          const contact: Reader.IContact = {
            performer: subject.id,
            action: row.action,
            kind: onBall ? "pivot" : "plant",
            ...(onBall ? { socket: "ball" as const } : {}),
            part: side === "left" ? "leftFoot" : "rightFoot",
            support: { kind: "ground", height: plantHeight[side] },
            start: plants[side],
            end,
            counterpart: null,
          };
          // A landing at the cut belongs to the next hold. The route
          // publishes the footfall but owns no positive plant interval.
          if (contact.start === end) (touchdowns ??= []).push(contact);
          else contacts.push(contact);
        }
        for (const step of travel.footfalls) {
          const leave = film(step.leave, step.leaveFraction), touch = film(step.time, step.timeFraction);
          if (leave >= stop) break;
          if (
            leave < touch &&
            (!knots.has(leave) ||
            knots.get(leave) === step.leave)
          ) {
            // Distinct ordered footfall instant.
          } else return motionFailure("motion.travel", "timing", row.action, "distinct footfall instants",
            "Film time cannot distinguish these steps.");
          plant(step.side, leave);
          const opposite = plants[step.side === "left" ? "right" : "left"];
          if (leave < opposite)
            flights.push({ start: leave, end: Math.min(opposite, stop) });
          plants[step.side] = touch;
          plantHeight[step.side] = step.point.y;
          knots.set(leave, step.leave);
          if (touch <= stop) knots.set(touch, step.time);
        }
        plant("left", row.interval.end);
        plant("right", row.interval.end);
        const final = track.value.at(knots.get(stop) ?? stop - start);
        root = stop === film(travel.seconds) ? travel.exit : final.root;
        let exitPose: IAutoMoviePose = {
          skeleton: rig.skeleton!.id,
          root: null,
          joints: [...joints.values()],
        };
        let exitBones = rig.resolve!(exitPose);
        for (const limb of ["leftLeg", "rightLeg"] as const) {
          const goal = final.limbs[limb];
          if (!goal) continue;
          const solved = fits.get(limb)!(
            root,
            exitPose,
            exitBones,
            goal,
            row.action,
          );
          if (!solved.success) return { ...solved, value: null };
          exitPose = solved.value.pose;
          exitBones = solved.value.bones;
        }
        const legJoints = exitPose.joints.filter((joint) =>
          /Leg|Foot|Toes/.test(joint.bone),
        );
        const exit: ITravelPose = {
          root,
          joints: legJoints,
          limbs: {},
          velocity: zero,
          angularVelocity: zero,
        };
        const ended = actions.some((other) => other.row !== row && other.row.overlay === null &&
          other.row.interval.start >= stop);
        walk.push({
          row,
          track: track.value,
          start,
          stop,
          offset: travelOffset,
          knots,
          flights,
          exit,
          ended,
        });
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
            goal.freedom || goal.elbow || (goal.limits?.length &&
              !goal.rotation))
          return motionFailure("motion.fit", "service", limb, "a supported world goal",
            "This fit needs a carrier, shared branch, clearance or contact solver.");
        holds.push({
          limb,
          start: a,
          end: Math.min(row.interval.end, b),
          action: row.action,
          goal: goal.touch ? { ...goal, reach: "exact" } : goal,
        });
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
          (part.props.shape === "flat" ||
            part.props.shape === "point" ||
            part.props.shape === "fist")) ||
          (pending &&
            part.type === "strike" &&
            part.props.effector?.type === "hand" &&
            part.props.effector.surface === "fist") ||
          part.type === "poseKeys" || part.type === "handSequence" || part.type === "handShape" ||
          part.type === "reachPoint" || part.type === "traceSwipe" ||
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
        if (leans && part.type === "trunkLean" && part !== leans.first)
          continue;
        if (adds && part.type === "add" && part !== adds.first) continue;
        const hand = part.type === "poseKeys"
          ? undefined
          : leans && part === leans.first
            ? leans
            : adds && part === adds.first
              ? adds
              : look
                ? prepareLook(
                    part,
                    times,
                    subject.id,
                    placement,
                    entered,
                    rig,
                    tracks,
                    part.type === "lookAt" && part.props.track === "frozen" && frozen
                      ? (id, site) =>
                          frozen(
                            id,
                            site,
                            times.get(part.props.start) ?? row.entry,
                          )
                      : fixed,
                    observe,
                    (name, filmSecond) => publish?.(row, { name, filmSecond }),
                  )
                : trunk
                  ? prepareTrunk(part, times, placement, entered, rig)
                  : part.type === "reachOpenPalmReturn"
                    ? prepareOpenPalm(
                        row,
                        part.props,
                        placement,
                        {
                          skeleton: rig.skeleton.id,
                          root: subject.motion?.pose.root ?? null,
                          joints: entered,
                        },
                        rig,
                        fits.get(`${part.props.side}Arm`)!,
                      )
                    : prepareHandKeys(
                        row,
                        part,
                        placement,
                        entered,
                        rig.parents.keys(),
                      );
        if (hand && !hand.success) {
          if (!look) return hand;
          const operand = parts.indexOf(part) - 1;
          return {
            ...hand,
            errors: hand.errors.map((error) => {
              if (operand < 0 || !error.segments.length) return error;
              const axis = `operands[${operand}].${error.segments.join(".")}`;
              return {
                ...error,
                performer: subject.id,
                act: row.program,
                instance,
                axis,
                segments: ["operands", operand, ...error.segments],
              };
            }),
          };
        }
        // A further pass of a loop enters where its first key stands, so its
        // keys start from that place with the first key's own frame taken out.
        const keys = part.type === "poseKeys"
          ? poseKeys(
              row,
              part.props,
              action.opening
                ? Rigid.prepareCompose(placement)(
                    Rigid.prepareRelative(action.opening)({
                      position: zero,
                      rotation: Q.identity(),
                    }),
                  )
                : placement,
              entered,
              rig.parents.keys(),
            )
          : hand?.value;
        if (!keys) return motionFailure("motion.pose", "parameter", row.action,
          "ordered keys with an available frame and supports", "Could not bind the requested pose keys.");
        if (keys.start > row.interval.end) continue;
        const stop = Math.min(row.interval.end, keys.end);
        const final = keys.read(stop, true);
        const pivot = part.type === "trunkLean" && final.frame && parts.some((
          p,
        ) => p.type === "footPlant" ||
          (part.props.recoil !== undefined && p.type === "footwork"))
          ? placement : undefined;
        if (final.frame && !pivot) root = final.frame;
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
          for (const joint of final.joints)
            if (!pivot || !/Leg|Foot/.test(joint.bone))
              joints.set(joint.bone, joint);
        }
        tracks.push({
          keys,
          stop,
          pivot,
          additive,
          fixedChannels: !additive && (part.type === "trunkTurn" || part.type === "poseKeys"),
        });
        continue;
      }
      return motionFailure(
        "motion.action",
        "service",
        part.type,
        "a bound action law",
        `Action ${row.action} (${row.program}) for ${subject.id} has unsupported part "${part.type}".`,
        [subject.id, row.action, part.type],
      );
    }
    if (row.overlay === null && row.interval.start < row.interval.end) {
      previousStart = firstContact;
      previousEnd = contacts.length;
      previousStop = row.interval.end;
      previousTouches = touchdowns;
    }
  }
  const bound = bind(
    subject,
    rig,
    tracks,
    contacts,
    walk,
    supports,
    holds,
    fits,
    warnings,
  );
  return {
    success: true,
    value: carried
      ? {
          ...bound,
          animated: true,
          groupMotion: null,
          articulated: undefined,
          footSpeed: () => null,
        }
      : bound,
  };
}

// Prieto et al. (1996) measured quiet-stance sway in millimetres; flag authored
// sway roughly an order of magnitude above that band as a retained warning witness.
const QUIET_SWAY_MAXIMUM = 0.05;
type Walk = { track: ITravelTrack; row: Reader.IAction; start: number; stop: number;
  flights: readonly { start: number; end: number }[];
  offset: number; knots: ReadonlyMap<number, number>; exit: ITravelPose; ended: boolean
};
type Goal = Pick<IAutoMovieHumanLimbGoal, "point" | "bend" | "rotation" | "reach" | "contact" | "limits">;
type Hold = { limb: AutoMovieHumanLimb; start: number; end: number; action: string; goal: Goal };

type Fit = NonNullable<ReturnType<typeof prepareLimbFit>>;

function bind(
  subject: Reader.ISubject,
  rig: IRig | undefined,
  tracks: readonly Track[],
  contacts: readonly Reader.IContact[],
  walk: readonly Walk[],
  supports: readonly Support[],
  holds: readonly Hold[],
  fits: ReadonlyMap<AutoMovieHumanLimb, Fit>,
  warnings: readonly Motion.IPlacedError[],
) {
  const times = new Set<number>();
  const rates = new Map<Bone, number>();
  let speed = 0, spin = 0;
  let continuous = !walk.length && !holds.length && !supports.length;
  let fingers = !holds.length && !supports.length;
  const footfalls = walk.flatMap(({ row, track, offset, stop }) => track.footfalls
    .filter(({ time }) => row.entry + (offset + time) <= stop)
    .map(({ side, point, velocity, time }, i): Reader.IFootfall => ({
    id: JSON.stringify([subject.id, row.action, row.occurrence.path, row.occurrence.iterations, i]),
    performer: subject.id, filmSecond: row.entry + (offset + time), point, velocity, foot: side === "left" ? "leftFoot" : "rightFoot",
  })));
  for (const { track } of supports)
    for (const event of track.footfalls) footfalls.push(event);
  function footSpeed(
    bone: Bone,
    radius: number,
    start: number,
    end: number,
  ): number | null {
    if (
      holds.some((h) => h.limb.endsWith("Leg") && h.start < end && h.end > start)
    )
      return null;
    const segment = supports.find(
      ({ row }) => row.interval.start <= start && end <= row.interval.end,
    );
    return segment?.track.footSpeed?.(bone, radius, start, end) ?? null;
  }
  // Direct pose curves always write their complete channel list. Once their
  // entry has been bound, a later identical write replaces all earlier ones.
  // Keep insertion order observable in the public joint array.
  let replaces = tracks.length > 1 && !tracks.some((track) => track.additive);
  let opening: ReturnType<Keys["read"]> | undefined;
  for (const { keys, stop, fixedChannels } of tracks) {
    const first = keys.read(keys.start, false);
    if (!keys.directTurn() || first.frame || first.joints.some((j) =>
      !/(Thumb|Index|Middle|Ring|Little)/.test(j.bone))) fingers = false;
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
      const entry = subject.motion?.pose.joints.find(
        (item) => item.bone === joint.bone,
      );
      if (joint.flexion !== (entry?.flexion ??
        0) || joint.abduction !== (entry?.abduction ??
        0) ||
          joint.twist !== (entry?.twist ?? 0)) continuous = false;
    }
    times.add(stop);
    for (const time of keys.times) if (time <= stop) times.add(time);
    speed += keys.speed;
    spin += keys.spin;
    for (const [bone, rate] of keys.rates)
      rates.set(bone, (rates.get(bone) ?? 0) + rate);
  }
  function startOf(track: Track): number {
    return track.keys.start;
  }
  // Parts can start out of declaration order. Keep their write order even
  // when they overlap. Only a support's entered pose replaces the prefix.
  const ordered = tracks.every(
    ({ keys }, i) => !i || tracks[i - 1]!.keys.start <= keys.start,
  );
  const orderedWalk = walk.every(
    ({ start }, i) => !i || walk[i - 1]!.start <= start,
  );
  function at(
    second: number,
    left: boolean,
    gaze?: Keys,
    projection?: IRig["resolve"] | null,
  ) {
    let pose: ReturnType<Keys["read"]> | undefined;
    let placedAt = -Infinity;
    const joints = new Map<Bone, IAutoMovieJointPose>();
    const support = supports[enteredCount(supports, (s) => s.row.interval.start, second, left) -
      1];
    const since = support?.row.interval.start ?? -Infinity;
    let supported = support && (second > support.row.interval.end || (second === support.row.interval.end && !left)
      ? support.exit : support.track.at(second, left));
    if (support && supported) {
      for (const joint of support.entered) joints.set(joint.bone, joint);
      placedAt = since;
      for (const joint of supported.joints) joints.set(joint.bone, joint);
    }
    const limit = ordered
      ? enteredCount(tracks, startOf, second, left)
      : tracks.length;
    const first = ordered && replaces && limit
      ? limit - 1
      : ordered && support
        ? enteredCount(tracks, startOf, since, true)
        : 0;
    const additiveErrors: IAutoMovieCompilerFinding[] = [];
    for (let i = first; i < limit; ++i) {
      const { keys, stop, pivot, additive } = tracks[i]!;
      if (
        keys.start < since ||
        (!ordered &&
        (second < keys.start ||
        (second === keys.start &&
        left)))
      )
        continue;
      const sample = keys.read(Math.min(second, stop), second <= stop && left);
      if (pivot && sample.frame && supported) {
        // A planted step owns hip translation and both ankle targets.
        // Add only the pivot offset and pitch, then fit the legs below.
        supported = { ...supported, root: { rotation: sample.frame.rotation,
          position: V.add(supported.root.position, V.subtract(sample.frame.position, pivot.position)) },
          velocity: supported.velocity && V.add(supported.velocity, sample.velocity),
          angularVelocity: sample.angularVelocity };
      } else if (sample.frame) {
        pose = second > stop || (second === stop && !left)
          ? { ...sample, velocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 } } : sample;
        placedAt = keys.start;
      }
      if (additive) {
        for (const joint of sample.joints) {
          const orig = additive.get(joint.bone);
          if (!orig) {
            joints.set(joint.bone, joint);
            continue;
          }
          const cur = joints.get(joint.bone) ??
            subject.motion?.pose.joints.find((
            item,
          ) => item.bone === joint.bone);
          const rest = AutoMovieHumanoidRestFrame[joint.bone];
          const blended: IAutoMovieJointPose = {
            bone: joint.bone,
            flexion: (cur?.flexion ?? rest?.flexion?.neutral ?? 0) + ((joint.flexion ?? orig[0]) - orig[0]),
            abduction: (cur?.abduction ?? rest?.abduction?.neutral ?? 0) + ((joint.abduction ?? orig[1]) - orig[1]),
            twist: (cur?.twist ?? rest?.twist?.neutral ?? 0) + ((joint.twist ?? orig[2]) - orig[2]),
          };
          const item = rig?.skeleton?.bones.find(
            (row) => row.bone === joint.bone,
          );
          const limits = item?.constraint ??
            (rig?.human ? Rom[joint.bone] : undefined);
          if (limits) {
            for (const axis of ["flexion", "abduction", "twist"] as const) {
              const value = blended[axis]!;
              const bound = limits[axis];
              const inRange = bound
                ? value >= bound.min && value <= bound.max
                : value === 0;
              if (!inRange)
                additiveErrors.push(...motionFailure("motion.trunk", "range", joint.bone,
                  "an additive joint angle within clinical range",
                  "The live additive blend exceeds the joint's clinical range.", [joint.bone, axis]).errors.map((
                    e,
                  ) => ({
                    ...e, location: { subject: subject.id, filmTime: second },
                  })));
            }
          }
          joints.set(joint.bone, blended);
        }
      } else {
        for (const joint of sample.joints)
          if (!pivot || !/Leg|Foot/.test(joint.bone))
            joints.set(joint.bone, joint);
      }
    }
    let walking = orderedWalk
      ? walk[enteredCount(walk, (s) => s.start, second, left) - 1]
      : undefined;
    if (!orderedWalk) for (const segment of walk) {
      if (segment.start > second || (segment.start === second && left)) break;
      walking = segment;
    }
    if (walking && placedAt >= walking.start) walking = undefined;
    const time = walking ? Math.min(second, walking.stop) : second;
    const afterWalk = !!walking &&
      (second > walking.stop ||
      (second === walking.stop &&
      !left &&
      walking.ended));
    const current = afterWalk
      ? undefined
      : walking?.track.at(walking.knots.get(time) ?? time - walking.start);
    const route = !walking && !pose
      ? supported
      : walking && afterWalk
        ? walking.exit
        : walking && current && (second === walking.stop && !left)
          ? {
              ...current,
              velocity: { x: 0, y: 0, z: 0 },
              angularVelocity: { x: 0, y: 0, z: 0 },
            }
          : current;
    if (walking && route) for (const joint of route.joints) {
      if (afterWalk && joints.has(joint.bone)) continue;
      // Gait supplies a sagittal swing. Unspecified lateral travel keeps
      // the measured hanging arm instead of reverting to the skin bind.
      const upper = joint.bone === "leftUpperArm" ||
        joint.bone === "rightUpperArm";
      const entry = upper && (joint.abduction === null || route.carried !== undefined) ? (joints.get(joint.bone) ??
        subject.motion?.pose.joints.find((item) => item.bone === joint.bone)) : undefined;
      const hanging = entry?.abduction ?? 0;
      joints.set(
        joint.bone,
        entry
          ? {
              ...joint,
              twist: joint.twist ?? entry.twist,
              abduction: joint.abduction === null
                ? entry.abduction
                : hanging + (route.carried ?? 1) * (joint.abduction - hanging),
            }
          : joint,
      );
    }
    if (gaze)
      for (const joint of gaze.read(second, left).joints)
      joints.set(joint.bone, joint);
    let motion = subject.motion;
    let bones = subject.bones;
    if ((joints.size || pose) && rig?.skeleton && rig.resolve) {
      const initial = subject.motion?.pose ??
        { skeleton: rig.skeleton.id, root: null, joints: [] };
      const updated = {
        ...initial,
        joints: [
          ...initial.joints.filter(({ bone }) => !joints.has(bone)),
          ...joints.values(),
        ],
      };
      motion =
        { expression: subject.motion?.expression ?? null, pose: updated };
      if (joints.size) {
        // A look needs the underlying joint angles. Only material targets
        // and active limb fits also require forward kinematics here.
        const resolve = projection === undefined || (route && fits.size) || holds.length
          ? rig.resolve
          : projection;
        bones = resolve ? resolve(updated) : null;
      }
    }
    const limbs: Reader.ILimb[] = [];
    const errors: IAutoMovieCompilerFinding[] = [...additiveErrors];
    function apply(action: string, limb: AutoMovieHumanLimb, goal: Goal) {
      if (!bones || !rig?.skeleton) return;
      const base = motion?.pose ??
        { skeleton: rig.skeleton.id, root: null, joints: [] };
      const result = fits.get(limb)!(
        route?.root ?? pose?.frame ?? subject.root,
        base,
        bones,
        goal,
        action,
      );
      if (!result.success) errors.push(...result.errors.map((error) => ({ ...error,
        location: { subject: subject.id, filmTime: second } })));
      if (!result.value) return;
      limbs.push(result.value.observation);
      bones = result.value.bones;
      motion =
        { pose: result.value.pose, expression: motion?.expression ?? null };
    }
    const active = walking ?? support;
    if (route && active) for (const limb of chains) {
      const goal = route.limbs[limb];
      if (!goal) continue;
      if (fits.has(limb)) apply(active.row.action, limb, goal);
      else errors.push(...motionFailure("motion.support", "reference", limb, "a retained limb chain",
        "No joint solver was prepared for the moving support.").errors);
    }
    for (const hold of holds) if ((hold.start < second ||
      (hold.start === second &&
      !left)) &&
        (second < hold.end ||
          (second === hold.end &&
          left) ||
          (hold.start === hold.end &&
          second === hold.start)))
      apply(hold.action, hold.limb, hold.goal);
    return { pose, bones, motion, route, limbs, errors };
  }
  const airborne = supports.flatMap(({ row, track }) => (track.airborne ?? [])
    .filter(({ start }) => start < row.interval.end)
    .map(({ start, end }) => ({ start, end: Math.min(end, row.interval.end) })));
  for (const walkSpan of walk)
    for (const flight of walkSpan.flights) airborne.push(flight);
  const motion = {
    times: [...times].sort((a, b) => a - b),
    speed,
    spin,
    joints: rates,
  };
  // Fingers cannot move the wrist. Between straight walks the shoulders
  // remain fixed and each fitted arm can carry its own joint rates.
  const articulated = fingers && orderedWalk && walk.every((
    { start, stop, track },
    i,
  ) =>
    track.sweep && (!i || walk[i - 1]!.stop <= start) &&
    !tracks.some((t) => t.keys.start < stop && t.stop > start)) ? { motion, walk } : undefined;
  return {
    at,
    contacts,
    footfalls,
    footSpeed,
    airborne,
    articulated,
    warnings,
    animated: supports.length + tracks.length + holds.length + walk.length > 0,
    groupMotion: continuous ? motion : null,
  };
}
