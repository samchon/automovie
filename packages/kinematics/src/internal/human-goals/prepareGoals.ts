import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareFreeReach } from "../human-action/prepareFreeReach";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareReachPoint } from "../hand-laws/prepareReachPoint";
import { admitHandCustody } from "../human-hand/admitHandCustody";
import { contactHands } from "../human-hand/contactHands";
import { uncutRow } from "../human-interruption/uncutRow";
import { prepareGripDrive } from "../human-hand/prepareGripDrive";
import { prepareGripDriveTool } from "../human-hand/prepareGripDriveTool";
import { prepareScore } from "../human-score/prepareScore";
import { motionFailure } from "../motion/motionFailure";
import { collectRefusals } from "../performance/collectRefusals";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRefusable } from "../performance/IRefusable";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IPreparedGoals } from "./IPreparedGoals";
import { drivenLimbs } from "./drivenLimbs";
import { joinedActions } from "./joinedActions";
import type { IInterruptedReach } from "./IInterruptedReach";
import { layReach } from "./layReach";
import { prepareThighBrace } from "./prepareThighBrace";
import { prepareCarrier } from "./prepareCarrier";
import { prepareDrawAcross } from "./prepareDrawAcross";
import { prepareLinkedWalk } from "./prepareLinkedWalk";
import { prepareMeetings } from "./prepareMeetings";
import { prepareBracedMeeting } from "./prepareBracedMeeting";
import { preparePartnerGrip } from "./preparePartnerGrip";
import { prepareReach } from "./prepareReach";
import { prepareReachFace } from "./prepareReachFace";
import { prepareRepeatStroke } from "./prepareRepeatStroke";

export { goalSites } from "./goalSites";
export type { IGoalTrack } from "./IGoalTrack";

/**
 * Bind the goals of every limb to the performers, props and sites that they name.
 *
 * Each action is bound for itself, so one run names every refused one. What a
 * refused action shares with a partner is refused with it.
 */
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
  holding?: Pick<IGoalContext, "grip" | "regrip">,
): IRefusable<IPreparedGoals> {
  const actors = new Set(subjects.map((actor) => actor.id));
  const actions = snapshot.timing.humans?.filter(({ row }) => actors.has(row.performer)) ?? [];
  const choices = new Map<string, string[]>();
  const driven = drivenLimbs(actions);
  const refused = collectRefusals((action) => joinedActions(action, actions));
  for (const { parts } of actions) for (const part of parts) {
    if (part.type !== "limb" || !part.props.alternatives) continue;
    const { group, goals } = part.props.alternatives;
    const common = choices.get(group);
    choices.set(group, common ? common.filter((id) => Object.hasOwn(goals, id)) : Object.keys(goals));
  }
  for (const [group, ids] of choices)
    if (ids.length !== 1) {
      const { errors } = motionFailure("motion.goal", ids.length ? "service" : "conflict", group,
        "one common alternative across the complete hold", ids.length
          ? "Multiple alternatives require a coupled feasibility solve."
          : "The limbs have no shared alternative.", ["alternatives", group]);
      for (const action of actions) if (action.parts.some((part) => part.type === "limb" && part.props.alternatives?.group === group))
        refused.add(action, errors);
    }
  const context: IGoalContext = {
    actors, props, rigs, base, driven, custody, grip: holding?.grip, regrip: holding?.regrip, locators, traceEntry, terminal: snapshot.timing.interval.end,
    declarations: new Map(props.declarations.map((prop) => [prop.id, prop])),
  };
  const meetings = prepareMeetings(context, actions);
  if (!meetings.success) return meetings;
  const resolvedMeetings = meetings.value;
  const links = prepareLinkedWalk(context, actions);
  if (!links.success) return links;
  const arms: IGoalTrack[] = [...links.value.arms];
  const contacts: Reader.IContact[] = [...(links.value.contacts ?? [])];
  const pins: IBodyPin[] = [...(links.value.pins ?? [])];
  const digits = new Map<string, ReturnType<typeof contactHands>>();
  const consumed = new Set<IHumanAction.Part>(links.value.consumed);
  const braced = new Map<string, Map<string, IGoalTrack>>();
  const carried = new Map<string, IGoalTrack>();
  /** The reaches that a redirected cut interrupted, by performer and side, until the next action has come. */
  const interrupted = new Map<string, IInterruptedReach & { readonly cut: number }>();
  let openings: Map<string, number> | undefined;
  const deferred: { action: IHumanAction; part: Extract<IHumanAction.Part, { type: "reachArm" }> }[] = [];
  const armKey = (performer: string, side: "left" | "right"): string => `${performer.length}:${performer}:${side}`;
  function dependsOnOtherLimb(
    row: Reader.IAction,
    parts: readonly IHumanAction.Part[],
    part: Extract<IHumanAction.Part, { type: "reachArm" }>,
  ): boolean {
    const ownArm = (side: "left" | "right", bone: string) =>
      bone.startsWith(side) && (bone.endsWith("Arm") || bone.endsWith("Hand") ||
        bone.includes("Thumb") || bone.includes("Index") || bone.includes("Middle") ||
        bone.includes("Ring") || bone.includes("Little"));
    const targetBones = (arm: Extract<IHumanAction.Part, { type: "reachArm" }>) => {
      const out: { entity: string; bone: string }[] = [];
      for (const stage of arm.props.stages) {
        if (stage.type !== "goal") continue;
        let target = stage.goal.target;
        while (target.type === "offset" || target.type === "proportional" || target.type === "extended")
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
        const other = parts.find((p): p is Extract<IHumanAction.Part, { type: "reachArm" }> =>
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
    action: IHumanAction,
    part: Extract<IHumanAction.Part, { type: "reachArm" }>,
  ): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    const { parts, row: { interval: { end: cut } } } = action;
    // What goes on beneath the next action is bound as if nothing had cut it. An arm on guard does not go on.
    const row = action.carry?.keep.includes("guard") ? action.row : uncutRow(action);
    const key = armKey(row.performer, part.props.side);
    const prior = carried.get(key);
    const first = part.props.stages[0];
    const left = interrupted.get(key);
    const under = left?.cut === row.entry ? left : undefined;
    interrupted.delete(key);
    let enteredWrist: Frame | undefined = under?.wrist;
    if (!under && prior && first?.type === "goal" && first.goal.effector.type === "held" &&
        prior.held === first.goal.effector.prop && prior.end === row.entry && !part.props.start) {
      const instant: Reader.IInstant = { filmSecond: row.entry, side: "left" };
      const owner = activeContext.base(row.performer, instant);
      if (!owner) return motionFailure("motion.reach", "reference", row.performer,
        "a measured wrist at the cut", "The preceding reach has no visible exit.");
      const exit = prior.at(instant, owner);
      if (!exit.success) return exit;
      if (exit.value?.rotation) enteredWrist = { position: exit.value.point, rotation: exit.value.rotation };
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
      ? parts.find((p) => p.type === "aim" && p.props.root === part.props.side + "Hand") : undefined;
    if (aim && consumed.has(aim)) return motionFailure("motion.aim", "conflict", row.action,
      "one held reach per aim", "The aimed axis has two controlling reaches.");
    const track = prepareReach(activeContext, resolvedMeetings, row, part.props, enteredWrist,
      repeat?.type === "of" ? repeat.props : undefined, partnerEntry, aim?.type === "aim" ? aim.props : undefined);
    if (!track.success) return track;
    if (aim) consumed.add(aim);
    if (repeat) consumed.add(repeat);
    let bound: IGoalTrack = track.value;
    if (under) {
      const arrival = row.instants.find(({ name }) => name === first?.start)?.filmSecond;
      if (arrival === undefined || arrival < under.end)
        return motionFailure("motion.interruption", "timing", row.action,
          `a first arrival of the hand at ${under.end} film seconds or later`,
          "The redirected reach is there before the movement that it turns off has ended.", [row.action, part.props.side]);
      // The interrupted reach keeps the arm until the new one takes it.
      const { performer, action: name, limb, start } = under.track;
      const index = arms.findIndex((arm) => arm.performer === performer && arm.action === name && arm.limb === limb && arm.start === start);
      arms[index] = { ...arms[index]!, end: Math.min(under.track.end, bound.start) };
      if (bound.start < under.end) bound = layReach(bound, under);
    }
    if (row !== action.row) {
      // The hand goes on in space, so that the next reach can turn it off there.
      bound = { ...bound, freeArm: undefined };
      if (bound.start >= cut) {
        // A reach that had not begun does not go on.
        consumed.add(part);
        return { success: true, value: null };
      }
      const end = Math.min(bound.end, ...(bound.keys ?? []).filter((time) => time >= cut));
      if (end >= cut) {
        const instant: Reader.IInstant = { filmSecond: end, side: "left" };
        const owner = activeContext.base(row.performer, instant);
        const last = owner && bound.at(instant, owner);
        if (last && !last.success) return last;
        if (!last?.value?.rotation) return motionFailure("motion.interruption", "reference", row.action,
          "a wrist where the interrupted movement would have ended", "The reach has no place there for the next one to leave from.",
          [row.action, part.props.side]);
        interrupted.set(key, { cut, track: bound, end, wrist: { position: last.value.point, rotation: last.value.rotation } });
      }
    }
    if (bound.held !== undefined) carried.set(key, bound);
    else carried.delete(key);
    contacts.push(...track.value.contacts.filter(({ start }) => start < cut || row === action.row)
      .map((contact) => contact.end <= cut ? contact : { ...contact, end: cut }));
    if (bound.start <= bound.end) {
      // A throw targets the palm, but moves the held prop until release.
      // Only a release inside this same reach can claim the passive carry.
      const launch = bound.held === undefined && parts.find((item) => {
        if (item.type !== "custodyLaunch" || !item.props.prop ||
            !item.props.sides.includes(part.props.side)) return false;
        const release = row.instants.find(({ name }) => name === item.props.time)?.filmSecond;
        return release !== undefined && bound.start < release && release <= bound.end;
      });
      arms.push(launch && launch.type === "custodyLaunch"
        ? { ...bound, held: launch.props.prop } : bound);
    }
    consumed.add(part);
    return { success: true, value: null };
  }
  function bindAction(action: IHumanAction): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { row, parts, score } = action;
  for (const part of parts) {
    if (score && (part.type === "voice" || part.type === "typing" ||
        (part.type === "pressSites" && part.props.arms !== "kept"))) {
      const passage = prepareScore(context, row, score);
      if (!passage.success) return passage;
      arms.push(...passage.value.arms);
      contacts.push(...passage.value.contacts);
    } else if (part.type === "limb" && (part.props.on || part.props.alternatives)) {
      const group = part.props.alternatives?.group;
      const track = prepareCarrier(context, row, part.props, group === undefined ? undefined : choices.get(group)![0]);
      if (!track.success) return track;
      if (track.value.start <= track.value.end) arms.push(track.value);
    } else if (part.type === "gripOn" && part.props.target.entity &&
        rigs.get(part.props.target.entity)?.human && part.props.target.entity !== row.performer) {
      const result = preparePartnerGrip(context, row, part.props);
      if (!result.success) return result;
      arms.push(result.value.arm);
      contacts.push(result.value.contact);
    } else if (part.type === "gripOn" && part.props.target.type === "site" &&
        (!part.props.target.entity || part.props.target.entity === row.performer) &&
        part.props.take !== true) {
      const { side, target, start, time, release, back, elbow, freedom } = part.props;
      // A flat palm lies on the site itself. What needs closed fingers, another
      // place on the body or a further stage has no law here.
      const { grip, along, offset, use, place, beneath, digits, stages, recourse, carrierRecourse, arrive } = part.props;
      const unread = Object.entries({ grip: grip === "power" ? undefined : grip, along: along ?? target.along, offset, use, place, beneath, digits,
        stages: stages?.length || undefined, recourse: recourse?.length || undefined,
        carrierRecourse: carrierRecourse?.length || undefined, arrive: arrive === "moving" || undefined,
      }).find(([, value]) => value !== undefined);
      if (unread) return motionFailure("motion.grip", "service", unread[0], "a flat palm on the site itself",
        "No law of a hand on its own body reads this field.", [row.action, unread[0]]);
      const track = prepareReach(context, resolvedMeetings, row, {
        side, start, back, ...(elbow ? { elbow } : {}),
        stages: [{
          type: "goal",
          start: time,
          ...(release !== undefined ? { end: release } : {}),
          touch: true,
          goal: {
            effector: { type: "hand", side, surface: "palm" },
            target: { type: "site", entity: row.performer, site: target.site },
            align: "contact",
            ...(freedom ? { freedom } : {}),
          },
        }],
      });
      if (!track.success) return track;
      if (track.value.start <= track.value.end) arms.push(track.value);
      const siteBone = rigs.get(row.performer)?.sites.get(target.site)?.bone;
      const tMap = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
      const gripStart = tMap.get(time);
      const gripEnd = release === undefined ? context.terminal : tMap.get(release);
      if (siteBone && gripStart !== undefined && gripEnd !== undefined && gripStart < gripEnd) {
        contacts.push({
          performer: row.performer,
          action: row.action,
          part: `${side}Hand`,
          kind: "grip",
          counterpart: row.performer,
          start: gripStart,
          end: Math.min(row.interval.end, gripEnd),
          support: { kind: "person", subject: row.performer, type: "bone", bone: siteBone },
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
    } else if (part.type === "reachPoint") {
      const track = prepareReachPoint(context, row, part.props);
      if (!track.success) return track;
      if (track.value.start <= track.value.end) arms.push(track.value);
    } else if (part.type === "drawAcross") {
      const result = prepareDrawAcross(context, row, part.props);
      if (!result.success) return result;
      arms.push(result.value.arm);
      contacts.push(...result.value.contacts);
      consumed.add(part);
    } else if (part.type === "gripDrive") {
      const { target } = part.props;
      if (carriedDrives && target.type === "site" && target.entity && custody?.some((item) =>
          item.prop === target.entity && item.bone && item.interval.start < row.interval.end &&
          row.interval.start < item.interval.end)) {
        carriedDrives.push({ row, part });
        continue;
      }
      const result = prepareGripDrive(context, resolvedMeetings, row, part.props);
      if (!result.value) return { success: false, value: null, errors: result.refusals.flatMap(({ errors }) => errors) };
      arms.push(result.value.arm);
      contacts.push(...result.value.contacts);
    } else if (part.type === "handSequence" && part.props.prop !== undefined) {
      const sides = digits.get(row.performer) ?? contactHands(actions, row.performer);
      digits.set(row.performer, sides);
      if (sides.has(part.props.side)) continue;
      const result = admitHandCustody(context, row, part.props);
      if (!result.success) return result;
    } else if (part.type === "bearingBear") {
      const result = prepareThighBrace(context, resolvedMeetings, row, part.props);
      if (!result.success) return result;
      arms.push(result.value.arm);
      if (result.value.contact) contacts.push(result.value.contact);
    } else if (part.type === "reachArm") {
      if (part.props.brace?.goal.target.type === "meeting") {
        const track = prepareBracedMeeting(context, row, part.props, braced);
        if (!track.success) return track;
        arms.push(track.value.arm);
        pins.push(track.value.elbow);
        consumed.add(part);
        continue;
      }
      // A reach that turns another one off waits for it.
      const waits = deferred.some((item) => item.part.props.side === part.props.side && item.action.row.performer === row.performer &&
        item.action.carry?.seconds === null && item.action.row.interval.end === row.entry);
      if (waits || dependsOnOtherLimb(row, parts, part)) {
        deferred.push({ action, part });
        continue;
      }
      const bound = bindReachArm(context, action, part);
      if (!bound.success) return bound;
      continue;
    } else if (part.type === "of" && part.props.stroke.type === "between" &&
        !parts.some((p) => p.type === "reachArm" && part.props.effector?.type === "hand" &&
          part.props.effector.side === p.props.side && part.props.start === p.props.stages[0]?.start)) {
      if (consumed.has(part)) continue;
      const track = prepareRepeatStroke(context, resolvedMeetings, row, part.props);
      if (!track.success) return track;
      if (track.value.start <= track.value.end) arms.push(track.value);
    } else continue;
    consumed.add(part);
  }
  return { success: true, value: null };
  }
  for (const action of actions) {
    if (refused.has(action)) continue;
    const bound = bindAction(action);
    if (!bound.success) refused.add(action, bound.errors);
  }
  for (const waiting of braced.values()) for (const track of waiting.values()) {
    const action = actions.find(({ row }) => row.performer === track.performer && row.action === track.action && row.entry === track.start)!;
    if (!refused.has(action)) refused.add(action, motionFailure("motion.meeting", "timing", null,
      "two matching elbow braces and turns", "The other arm has no matching brace window or turn sequence.").errors);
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
            fit = prepareLimbFit(rig, arm.limb, true);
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
      const bound = bindReachArm(settledContext, item.action, item.part);
      if (!bound.success) {
        refused.add(item.action, bound.errors);
        continue;
      }
      const followLimb = item.part.props.side === "left" ? "rightArm" as const : "leftArm" as const;
      for (let idx = beforeCount; idx < arms.length; ++idx) {
        if (!arms[idx]!.follows) arms[idx] = { ...arms[idx]!, follows: followLimb };
      }
    }
  }
  return refused.failure() ?? { success: true, value: { arms, contacts, pins, consumed } };
}
