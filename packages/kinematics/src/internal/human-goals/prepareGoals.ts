import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareFreeReach } from "../human-action/prepareFreeReach";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { worksArm } from "../human-action/worksArm";
import { admitHandCustody } from "../human-hand/admitHandCustody";
import { contactHands } from "../human-hand/contactHands";
import { prepareGripDrive } from "../human-hand/prepareGripDrive";
import { prepareGripDriveTool } from "../human-hand/prepareGripDriveTool";
import { prepareScore } from "../human-score/prepareScore";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IPreparedGoals } from "./IPreparedGoals";
import { drivenLimbs } from "./drivenLimbs";
import { prepareBracedMeeting } from "./prepareBracedMeeting";
import { prepareCarrier } from "./prepareCarrier";
import { prepareCollarReach } from "./prepareCollarReach";
import { prepareDrawAcross } from "./prepareDrawAcross";
import { prepareJoinedHands } from "./prepareJoinedHands";
import { prepareLinkedWalk } from "./prepareLinkedWalk";
import { prepareMeetings } from "./prepareMeetings";
import { preparePartnerGrip } from "./preparePartnerGrip";
import { preparePartnerReaches } from "./preparePartnerReaches";
import { prepareReach } from "./prepareReach";
import { prepareReachFace } from "./prepareReachFace";
import { prepareReachPoint } from "./prepareReachPoint";
import { prepareRepeatStroke } from "./prepareRepeatStroke";
import { prepareThighBrace } from "./prepareThighBrace";
import { prepareTraceSwipe } from "./prepareTraceSwipe";

export type { IGoalTrack } from "./IGoalTrack";
export { goalSites } from "./goalSites";

export function prepareGoals(
  snapshot: IPerformanceSnapshot,
  props: IRetainedProps,
  rigs: Rigs,
  subjects: readonly Reader.ISubject[],
  base: IGoalContext["base"],
  custody?: readonly Reader.ICustody[],
  locators?: IGoalContext["locators"],
  traceEntry?: IGoalContext["traceEntry"],
  carriedDrives?: { row: Reader.IAction; part: Extract<IHumanAction.Part, { type: "gripDrive" }> }[],
  refineInitialGrip?: IGoalContext["refineInitialGrip"],
  solvedSpins?: IGoalContext["solvedSpins"],
  visit?: IGoalContext["visit"],
): IAutoMovieResult<IPreparedGoals, IAutoMovieCompilerFinding, null> {
  const actors = new Set(subjects.map((actor) => actor.id));
  const actions = snapshot.timing.humans?.filter(({ row }) => actors.has(row.performer)) ??
    [];
  const choices = new Map<string, string[]>();
  const driven = drivenLimbs(actions, rigs);
  for (const { parts } of actions) for (const part of parts) {
    if (part.type !== "limb" || !part.props.alternatives) continue;
    const { group, goals } = part.props.alternatives;
    const common = choices.get(group);
    choices.set(
      group,
      common
        ? common.filter((id) => Object.hasOwn(goals, id))
        : Object.keys(goals),
    );
  }
  for (const [group, ids] of choices)
    if (ids.length !== 1) {
      visit?.(actions.find(({ parts }) => parts.some((part) =>
        part.type === "limb" && part.props.alternatives?.group === group))?.row);
      return motionFailure(
        "motion.goal",
        ids.length ? "service" : "conflict",
        group,
        "one common alternative across the complete hold",
        ids.length
          ? "Multiple alternatives require a coupled feasibility solve."
          : "The limbs have no shared alternative.",
        ["alternatives", group],
      );
    }
  const context: IGoalContext = {
    actors,
    props,
    rigs,
    base,
    driven,
    custody,
    solvedSpins,
    refineInitialGrip,
    locators,
    traceEntry,
    visit,
    terminal: snapshot.timing.interval.end,
    declarations: new Map(props.declarations.map((prop) => [prop.id, prop])),
  };
  const meetings = prepareMeetings(context, actions);
  if (!meetings.success) return meetings;
  const resolvedMeetings = meetings.value;
  const links = prepareLinkedWalk(context, actions);
  if (!links.success) return links;
  const joined = prepareJoinedHands(context, actions, links.value.consumed);
  if (!joined.success) return joined;
  const arms: IGoalTrack[] = [...links.value.arms, ...joined.value.arms];
  const contacts: Reader.IContact[] = [
    ...(links.value.contacts ?? []),
    ...joined.value.contacts,
  ];
  const digits = new Map<string, ReturnType<typeof contactHands>>();
  const consumed = new Set<IHumanAction.Part>(links.value.consumed);
  const braced = new Map<string, Map<string, IGoalTrack>>();
  const carried = new Map<string, IGoalTrack>();
  let openings: Map<string, number> | undefined;
  const deferred: { row: Reader.IAction; parts: readonly IHumanAction.Part[]; part: Extract<IHumanAction.Part, { type: "reachArm" }> }[] = [];
  function dependsOnOtherLimb(
    row: Reader.IAction,
    parts: readonly IHumanAction.Part[],
    part: Extract<IHumanAction.Part, { type: "reachArm" }>,
  ): boolean {
    const ownArm = (side: "left" | "right", bone: string) =>
      bone.startsWith(side) && (bone.endsWith("Arm") || bone.endsWith("Hand") ||
        bone.includes("Thumb") || bone.includes("Index") || bone.includes("Middle") ||
        bone.includes("Ring") || bone.includes("Little"));
    const targetBones = (
      arm: Extract<IHumanAction.Part, { type: "reachArm" }>,
    ) => {
      const out: { entity: string; bone: string }[] = [];
      for (const stage of arm.props.stages) {
        if (stage.type !== "goal") continue;
        let target = stage.goal.target;
        while (
          target.type === "offset" ||
          target.type === "proportional" ||
          target.type === "extended"
        )
          target = target.of;
        if (target.type !== "site" && target.type !== "link") continue;
        const entity = target.entity ?? row.performer;
        if (!actors.has(entity)) continue;
        const name = target.type === "site" ? target.site : target.link;
        const bone = rigs.get(entity)?.sites.get(name)?.bone ?? name;
        out.push({ entity, bone });
      }
      return out;
    };
    const otherSide = part.props.side === "left" ? "right" : "left";
    for (const { entity, bone } of targetBones(part)) {
      if (entity !== row.performer) {
        if (driven.get(entity)?.has(bone)) return true;
      } else if (ownArm(otherSide, bone) && driven.get(entity)?.has(bone)) {
        const other = parts.find((
          p,
        ): p is Extract<IHumanAction.Part, { type: "reachArm" }> =>
          p.type === "reachArm" && p.props.side === otherSide);
        const cyclic = other && targetBones(other).some((ref) =>
          ref.entity === row.performer && ownArm(part.props.side, ref.bone));
        if (!cyclic) return true;
      }
    }
    return false;
  }
  function bindReachArm(
    activeContext: IGoalContext,
    row: Reader.IAction,
    parts: readonly IHumanAction.Part[],
    part: Extract<IHumanAction.Part, { type: "reachArm" }>,
  ): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    const key = `${row.performer.length}:${row.performer}:${part.props.side}`;
    const prior = carried.get(key);
    const first = part.props.stages[0];
    let enteredWrist: Frame | undefined;
    if (prior && first?.type === "goal" && first.goal.effector.type === "held" &&
        prior.held === first.goal.effector.prop && prior.end === row.entry && !part.props.start) {
      const instant: Reader.IInstant = { filmSecond: row.entry, side: "left" };
      const owner = activeContext.base(row.performer, instant);
      if (!owner) return motionFailure("motion.reach", "reference", row.performer,
        "a measured wrist at the cut", "The preceding reach has no visible exit.");
      const exit = prior.at(instant, owner);
      if (!exit.success) return exit;
      if (exit.value?.rotation)
        enteredWrist =
          { position: exit.value.point, rotation: exit.value.rotation };
    }
    const repeat = parts.find((p) => p.type === "of" && p.props.effector?.type === "hand" &&
      p.props.effector.side === part.props.side && p.props.start === first?.start);
    if (repeat && consumed.has(repeat)) return motionFailure("motion.reach", "conflict", row.action,
      "one arm per stroke", "The same hand stroke was claimed by two reaches.");
    let partnerEntry: number | undefined;
    if (repeat?.type === "of" && repeat.props.stroke.type === "between" &&
        first?.type === "goal" && first.goal.target.type === "site" && first.goal.target.entity) {
      if (!openings) {
        openings = new Map();
        for (const { performer, entry } of snapshot.timing.actions)
          openings.set(performer, Math.min(entry, openings.get(performer) ?? Infinity));
      }
      partnerEntry = openings.get(first.goal.target.entity);
    }
    const aim = first?.type === "goal" && first.goal.effector.type === "held"
      ? parts.find(
          (p) => p.type === "aim" && p.props.root === part.props.side + "Hand",
        )
      : undefined;
    if (aim && consumed.has(aim)) return motionFailure("motion.aim", "conflict", row.action,
      "one held reach per aim", "The aimed axis has two controlling reaches.");
    const track = prepareReach(
      activeContext,
      resolvedMeetings,
      row,
      part.props,
      enteredWrist,
      repeat?.type === "of" ? repeat.props : undefined,
      partnerEntry,
      aim?.type === "aim" ? aim.props : undefined,
    );
    if (!track.success) return track;
    if (aim) consumed.add(aim);
    if (repeat) consumed.add(repeat);
    if (track.value.held !== undefined) carried.set(key, track.value);
    else carried.delete(key);
    contacts.push(...track.value.contacts);
    let handled = false;
    const ownSiteTarget = first?.type === "goal" && first.goal.target.type === "site" &&
      (!first.goal.target.entity || first.goal.target.entity === row.performer)
      ? first.goal.target : undefined;
    if (first?.type === "goal" && part.props.stages.length === 1 && !repeat &&
        first.goal.effector.type === "hand" && !part.props.elbow && track.value.held === undefined &&
        (first.goal.track !== "live" || ownSiteTarget !== undefined)) {
      const arrival = row.instants.find(
        (item) => item.name === first.start,
      )?.filmSecond;
      const release = row.instants.find(
        (item) => item.name === first.end,
      )?.filmSecond;
      const rig = rigs.get(row.performer);
      const fit = rig?.skeleton && rig.human
        ? prepareLimbFit(rig, track.value.limb)
        : null;
      const actor = arrival !== undefined
        ? activeContext.base(row.performer, { filmSecond: arrival })
        : undefined;
      const goal = arrival !== undefined && actor
        ? track.value.at({ filmSecond: arrival }, actor)
        : undefined;
      const pose = actor?.motion?.pose ??
        (rig?.skeleton ? { skeleton: rig.skeleton.id, root: null, joints: [] } : undefined);
      const needsCollar = fit && actor?.bones && pose && goal?.success && goal.value
        ? !fit(actor.root, goal.value.fitted?.pose ?? pose, goal.value.fitted?.bones ?? actor.bones, goal.value, row.action).success
        : false;
      const ownContactBone = ownSiteTarget && rig
        ? rig.sites.get(ownSiteTarget.site)?.bone
        : undefined;
      if (needsCollar && arrival !== undefined && release !== undefined &&
          track.value.start < arrival && arrival <= release && release < track.value.end) {
        const assisted = prepareCollarReach(
          activeContext,
          track.value,
          part.props.side,
          arrival,
          release,
          ownContactBone,
          !worksArm(parts, part.props.side === "left" ? "right" : "left"),
        );
        if (!assisted.success) return assisted;
        arms.push(assisted.value);
        handled = true;
      }
    }
    if (!handled && track.value.start <= track.value.end) {
      // A throw targets the palm, but moves the held prop until release.
      // Only a release inside this same reach can claim the passive carry.
      const launch = track.value.held === undefined && parts.find((item) => {
        if (item.type !== "custodyLaunch" || !item.props.prop ||
            !item.props.sides.includes(part.props.side)) return false;
        const release = row.instants.find(({ name }) => name === item.props.time)?.filmSecond;
        return release !== undefined && track.value.start < release && release <= track.value.end;
      });
      arms.push(
        launch && launch.type === "custodyLaunch"
          ? { ...track.value, held: launch.props.prop }
          : track.value,
      );
    }
    consumed.add(part);
    return { success: true, value: null };
  }
  for (const { row, parts, score } of actions) for (const part of parts) {
    visit?.(row);
    if (score && (part.type === "voice" || part.type === "typing" ||
        (part.type === "pressSites" && part.props.arms !== "kept"))) {
      const passage = prepareScore(context, row, score);
      if (!passage.success) return passage;
      arms.push(...passage.value.arms);
      contacts.push(...passage.value.contacts);
    } else if (
      part.type === "limb" &&
      (part.props.on ||
      part.props.alternatives)
    ) {
      const group = part.props.alternatives?.group;
      const track = prepareCarrier(
        context,
        row,
        part.props,
        group === undefined ? undefined : choices.get(group)![0],
      );
      if (!track.success) return track;
      if (track.value.start <= track.value.end) arms.push(track.value);
    } else if (part.type === "gripOn" && part.props.target.entity &&
        rigs.get(part.props.target.entity)?.human && part.props.target.entity !== row.performer) {
      const result = preparePartnerGrip(
        context,
        meetings.value,
        row,
        part.props,
        actions,
      );
      if (!result.success) return result;
      arms.push(result.value.arm);
      contacts.push(result.value.contact);
    } else if (part.type === "gripOn" && part.props.target.type === "site" &&
        (!part.props.target.entity ||
          part.props.target.entity === row.performer) &&
        part.props.take !== true) {
      const { side, target, start, time, release, back } = part.props;
      const track = prepareReach(context, meetings.value, row, {
        side, start, back,
        stages: [{
          type: "goal",
          start: time,
          ...(release !== undefined ? { end: release } : {}),
          touch: true,
          goal: {
            effector: { type: "hand", side, surface: "palm" },
            target: { type: "site", entity: row.performer, site: target.site },
            align: "contact",
          },
        }],
      });
      if (!track.success) return track;
      if (track.value.start <= track.value.end) arms.push(track.value);
      const siteBone = rigs.get(row.performer)?.sites.get(target.site)?.bone;
      const tMap = new Map(
        row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
      );
      const gripStart = tMap.get(time);
      const gripEnd = release === undefined
        ? context.terminal
        : tMap.get(release);
      if (
        siteBone &&
        gripStart !== undefined &&
        gripEnd !== undefined &&
        gripStart < gripEnd
      ) {
        contacts.push({
          performer: row.performer,
          action: row.action,
          part: `${side}Hand`,
          kind: "grip",
          counterpart: row.performer,
          start: gripStart,
          end: Math.min(row.interval.end, gripEnd),
          support: {
            kind: "person",
            subject: row.performer,
            type: "bone",
            bone: siteBone,
          },
        });
      }
    } else if (part.type === "gripDriveTool") {
      const result = prepareGripDriveTool(context, row, part.props);
      if (!result.success) return result;
      arms.push(result.value.arm);
      contacts.push(...result.value.contacts);
      consumed.add(part);
    } else if (part.type === "reachFace") {
      const result = prepareReachFace(context, row, part.props);
      if (!result.success) return result;
      arms.push(result.value.arm);
      contacts.push(...result.value.contacts);
      consumed.add(part);
    } else if (part.type === "reachPoint" || part.type === "traceSwipe") {
      const track = part.type === "reachPoint"
        ? prepareReachPoint(context, row, part.props)
        : prepareTraceSwipe(context, row, part.props);
      if (!track.success) return track;
      if (track.value.start <= track.value.end) arms.push(track.value);
      consumed.add(part);
    } else if (part.type === "drawAcross") {
      const result = prepareDrawAcross(context, row, part.props);
      if (!result.success) return result;
      arms.push(result.value.arm);
      contacts.push(...result.value.contacts);
      consumed.add(part);
    } else if (part.type === "gripDrive") {
      const { target } = part.props;
      if (carriedDrives && target.type === "site" && target.entity && custody?.some((
        item,
      ) =>
          item.prop === target.entity && item.bone && item.interval.start < row.interval.end &&
          row.interval.start < item.interval.end)) {
        carriedDrives.push({ row, part });
        continue;
      }
      const result = prepareGripDrive(context, meetings.value, row, part.props);
      if (!result.success) return result;
      arms.push(result.value.arm);
      contacts.push(...result.value.contacts);
    } else if (part.type === "handSequence" && part.props.prop !== undefined) {
      const sides = digits.get(row.performer) ??
        contactHands(actions, row.performer);
      digits.set(row.performer, sides);
      if (sides.has(part.props.side)) continue;
      const result = admitHandCustody(context, row, part.props);
      if (!result.success) return result;
    } else if (part.type === "bearingBear") {
      const result = prepareThighBrace(
        context,
        meetings.value,
        row,
        part.props,
      );
      if (!result.success) return result;
      arms.push(result.value.arm);
      if (result.value.contact) contacts.push(result.value.contact);
    } else if (part.type === "reachArm") {
      if (part.props.brace?.goal.target.type === "meeting") {
        const track = prepareBracedMeeting(context, row, part.props, braced);
        if (!track.success) return track;
        arms.push(track.value);
        consumed.add(part);
        continue;
      }
      if (dependsOnOtherLimb(row, parts, part)) {
        deferred.push({ row, parts, part });
        continue;
      }
      const bound = bindReachArm(context, row, parts, part);
      if (!bound.success) return bound;
      continue;
    } else if (part.type === "of" && part.props.stroke.type === "between" &&
        !parts.some((p) => p.type === "reachArm" && part.props.effector?.type === "hand" &&
          part.props.effector.side === p.props.side && part.props.start === p.props.stages[0]?.start)) {
      if (consumed.has(part)) continue;
      const track = prepareRepeatStroke(
        context,
        meetings.value,
        row,
        part.props,
      );
      if (!track.success) return track;
      if (track.value.start <= track.value.end) arms.push(track.value);
    } else if (part.type === "meetingLink") {
      if (consumed.has(part)) continue;
      const { partner, holds, role, compliance, delay, anchor } = part.props;
      if (!actors.has(partner) || partner === row.performer)
        return motionFailure("motion.link", "reference", partner, "a distinct bound partner and one or more holds",
          "The partner, action or holds are missing.", [row.action, "partner"]);
      if (!holds.length)
        return motionFailure("motion.link", "reference", partner, "a distinct bound partner and one or more holds",
          "The partner, action or holds are missing.", [row.action, "holds"]);
      if (anchor !== undefined && !actions.some((action) =>
            action.row.performer === partner && action.row.action === anchor))
        return motionFailure("motion.link", "reference", partner, "a distinct bound partner and one or more holds",
          "The partner, action or holds are missing.", [row.action, "anchor"]);
      if (role !== "lead")
        return motionFailure("motion.link", "service", role, "a lead on its own gait",
          "Following, delay and compliance require the partner's resolved gait.", [row.action, "role"]);
      if (compliance)
        return motionFailure("motion.link", "range", role, "a lead on its own gait",
          "Following, delay and compliance require the partner's resolved gait.", [row.action, "compliance"]);
      if (delay !== undefined)
        return motionFailure("motion.link", "service", role, "a lead on its own gait",
          "Following, delay and compliance require the partner's resolved gait.", [row.action, "delay"]);
      const reaches = preparePartnerReaches(
        context,
        meetings.value,
        row,
        part.props,
        joined.value.holds,
      );
      if (!reaches.success) return reaches;
      arms.push(...reaches.value.arms);
      contacts.push(...reaches.value.contacts);
    } else continue;
    consumed.add(part);
  }
  const [unanswered] = braced.values();
  if (unanswered) {
    const [arm] = unanswered.values();
    visit?.(
      arm && actions.find(({ row }) => row.performer === arm.performer && row.action === arm.action)?.row,
    );
    return motionFailure(
      "motion.meeting",
      "timing",
      null,
      "two matching elbow braces and turns",
      "The other arm has no matching brace window or turn sequence.",
    );
  }
  if (deferred.length) {
    const passOne = [...arms];
    const fits = new Map<string, ReturnType<typeof prepareLimbFit>>();
    const freePaths = new Map<IGoalTrack, ReturnType<typeof prepareFreeReach>>();
    const settledContext: IGoalContext = {
      ...context,
      base(id, instant) {
        const actor = context.base(id, instant);
        const rig = rigs.get(id);
        if (!actor?.bones || !rig?.skeleton || !rig.resolve) return actor;
        const t = instant.filmSecond;
        const left = instant.side === "left" || (instant.side === undefined && t === context.terminal);
        const active = passOne.filter((arm) => arm.performer === id &&
          (arm.start === arm.end ? t === arm.start : left ? arm.start < t && t <= arm.end : arm.start <= t && t < arm.end));
        if (!active.length) return actor;
        let pose = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
        let bones = actor.bones;
        const limbs = [...actor.limbs];
        for (const arm of active) {
          const fitKey = `${id}:${arm.limb}`;
          let fit = fits.get(fitKey);
          if (fit === undefined) {
            fit = prepareLimbFit(rig, arm.limb);
            fits.set(fitKey, fit);
          }
          if (!fit) continue;
          let freePath = freePaths.get(arm);
          if (freePath === undefined && arm.freeArm) {
            freePath = prepareFreeReach(arm, rig, fit);
            freePaths.set(arm, freePath);
          }
          const freeSample = freePath?.(t)?.(t, pose, actor.root);
          if (freeSample) {
            const fitted = fit(actor.root, freeSample.pose, freeSample.bones, freeSample.goal, arm.action);
            if (!fitted.success) continue;
            pose = fitted.value.pose;
            bones = fitted.value.bones;
            limbs.push(fitted.value.observation);
            continue;
          }
          const goal = arm.at(instant, { ...actor, bones, motion: actor.motion ? { ...actor.motion, pose } : { pose, expression: null }, limbs });
          if (!goal.success || !goal.value) continue;
          const fitted = fit(actor.root, goal.value.fitted?.pose ?? pose, goal.value.fitted?.bones ?? bones, goal.value, arm.action);
          if (!fitted.success) continue;
          pose = fitted.value.pose;
          bones = fitted.value.bones;
          limbs.push(fitted.value.observation);
        }
        return { ...actor, bones, motion: actor.motion ? { ...actor.motion, pose } : { pose, expression: null }, limbs };
      },
    };
    for (const item of deferred) {
      const beforeCount = arms.length;
      visit?.(item.row);
      const bound = bindReachArm(
        settledContext,
        item.row,
        item.parts,
        item.part,
      );
      if (!bound.success) return bound;
      const followLimb = item.part.props.side === "left"
        ? "rightArm" as const
        : "leftArm" as const;
      for (let idx = beforeCount; idx < arms.length; ++idx) {
        if (!arms[idx]!.follows)
          arms[idx] = { ...arms[idx]!, follows: followLimb };
      }
    }
  }
  return { success: true, value: { arms, contacts, consumed } };
}
