import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { admitHandCustody } from "../human-hand/admitHandCustody";
import { contactHands } from "../human-hand/contactHands";
import { prepareGripDrive } from "../human-hand/prepareGripDrive";
import { prepareScore } from "../human-score/prepareScore";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IPreparedGoals } from "./IPreparedGoals";
import { drivenLimbs } from "./drivenLimbs";
import { prepareThighBrace } from "./prepareThighBrace";
import { prepareCarrier } from "./prepareCarrier";
import { prepareLinkedWalk } from "./prepareLinkedWalk";
import { prepareLowFiveArm } from "./prepareLowFiveArm";
import { prepareMeetings } from "./prepareMeetings";
import { preparePartnerGrip } from "./preparePartnerGrip";
import { prepareReach } from "./prepareReach";

export { goalSites } from "./goalSites";
export type { IGoalTrack } from "./IGoalTrack";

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
): IAutoMovieResult<IPreparedGoals, IAutoMovieCompilerFinding, null> {
  const actors = new Set(subjects.map((actor) => actor.id));
  const actions = snapshot.timing.humans?.filter(({ row }) => actors.has(row.performer)) ?? [];
  const choices = new Map<string, string[]>();
  const driven = drivenLimbs(actions);
  for (const { parts } of actions) for (const part of parts) {
    if (part.type !== "limb" || !part.props.alternatives) continue;
    const { group, goals } = part.props.alternatives;
    const common = choices.get(group);
    choices.set(group, common ? common.filter((id) => Object.hasOwn(goals, id)) : Object.keys(goals));
  }
  for (const [group, ids] of choices)
    if (ids.length !== 1) return motionFailure("motion.goal", ids.length ? "service" : "conflict", group,
      "one common alternative across the complete hold", ids.length
        ? "Multiple alternatives require a coupled feasibility solve."
        : "The limbs have no shared alternative.", ["alternatives", group]);
  const context: IGoalContext = {
    actors, props, rigs, base, driven, custody, locators, traceEntry, terminal: snapshot.timing.interval.end,
    declarations: new Map(props.declarations.map((prop) => [prop.id, prop])),
  };
  const meetings = prepareMeetings(context, actions);
  if (!meetings.success) return meetings;
  const links = prepareLinkedWalk(context, actions);
  if (!links.success) return links;
  const arms: IGoalTrack[] = [...links.value.arms];
  const contacts: Reader.IContact[] = [...(links.value.contacts ?? [])];
  const digits = new Map<string, ReturnType<typeof contactHands>>();
  const consumed = new Set<IHumanAction.Part>(links.value.consumed);
  const carried = new Map<string, IGoalTrack>();
  let openings: Map<string, number> | undefined;
  for (const { row, parts, score } of actions) for (const part of parts) {
    if (score && (part.type === "voice" || part.type === "typing")) {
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
        rigs.get(part.props.target.entity)?.human) {
      const result = preparePartnerGrip(context, meetings.value, row, part.props);
      if (!result.success) return result;
      arms.push(result.value.arm);
      contacts.push(result.value.contact);
    } else if (part.type === "gripDrive") {
      const { target } = part.props;
      if (carriedDrives && target.type === "site" && target.entity && custody?.some((item) =>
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
      const sides = digits.get(row.performer) ?? contactHands(actions, row.performer);
      digits.set(row.performer, sides);
      if (sides.has(part.props.side)) continue;
      const result = admitHandCustody(context, row, part.props);
      if (!result.success) return result;
    } else if (part.type === "bearingBear") {
      const result = prepareThighBrace(context, meetings.value, row, part.props);
      if (!result.success) return result;
      arms.push(result.value.arm);
      if (result.value.contact) contacts.push(result.value.contact);
    } else if (part.type === "reachArm") {
      const key = JSON.stringify([row.performer, part.props.side]);
      const prior = carried.get(key);
      const first = part.props.stages[0];
      let enteredWrist: Frame | undefined;
      if (prior && first?.type === "goal" && first.goal.effector.type === "held" &&
          prior.held === first.goal.effector.prop && prior.end === row.entry && !part.props.start) {
        const instant: Reader.IInstant = { filmSecond: row.entry, side: "left" };
        const owner = base(row.performer, instant);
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
      const track = prepareReach(context, meetings.value, row, part.props, enteredWrist,
        repeat?.type === "of" ? repeat.props : undefined, partnerEntry, aim?.type === "aim" ? aim.props : undefined);
      if (!track.success) return track;
      if (aim) consumed.add(aim);
      if (repeat) consumed.add(repeat);
      if (track.value.held !== undefined) carried.set(key, track.value);
      else carried.delete(key);
      contacts.push(...track.value.contacts);
      if (first?.type === "goal" && first.goal.target.type === "meeting" &&
          first.goal.target.meeting.kind === "lowFive" && !first.goal.target.meeting.at) {
        const arrival = row.instants.find((item) => item.name === first.start)?.filmSecond;
        const release = row.instants.find((item) => item.name === first.end)?.filmSecond;
        if (part.props.stages.length !== 1 || repeat || arrival === undefined || release === undefined ||
            !(track.value.start < arrival && arrival <= release && release < track.value.end))
          return motionFailure("motion.meeting", "timing", row.action, "one complete approach and rebound",
            "The low five requires a single hold and a free return.");
        const palm = prepareLowFiveArm(context, track.value, part.props.side, arrival, release);
        if (!palm.success) return palm;
        arms.push(palm.value);
      } else if (track.value.start <= track.value.end) {
        // A throw targets the palm, but moves the held prop until release.
        // Only a release inside this same reach can claim the passive carry.
        const launch = track.value.held === undefined && parts.find((item) => {
          if (item.type !== "custodyLaunch" || !item.props.prop ||
              !item.props.sides.includes(part.props.side)) return false;
          const release = row.instants.find(({ name }) => name === item.props.time)?.filmSecond;
          return release !== undefined && track.value.start < release && release <= track.value.end;
        });
        arms.push(launch && launch.type === "custodyLaunch"
          ? { ...track.value, held: launch.props.prop } : track.value);
      }
    } else if (part.type === "meetingLink") {
      if (consumed.has(part)) continue;
      const { partner, start, end, holds, role, compliance, delay, anchor } = part.props;
      if (!actors.has(partner) || partner === row.performer || !holds.length ||
          (anchor !== undefined && !actions.some((action) =>
            action.row.performer === partner && action.row.action === anchor)))
        return motionFailure("motion.link", "reference", partner, "a distinct bound partner and one or more holds",
          "The partner, action or holds are missing.", [row.action, partner]);
      if (role !== "lead" || compliance || delay !== undefined)
        return motionFailure("motion.link", "service", role, "a lead on its own gait",
          "Following, delay and compliance require the partner's resolved gait.", [row.action, partner]);
      for (const { effector, kind, on } of holds) {
        if (kind !== "bear" || effector.type !== "hand" || (on.entity !== undefined && on.entity !== partner))
          return motionFailure("motion.link", "service", kind, "a hand bearing on its partner",
            "The hold requires a different chain or a grip solution.", [row.action, partner]);
        const track = prepareReach(context, meetings.value, row, {
          side: effector.side, start, back: end, stages: [{ type: "goal", start, end, touch: true,
            goal: { effector, target: { ...on, entity: partner }, align: "contact", track: "live" } }],
        });
        if (!track.success) return track;
        if (track.value.start <= track.value.end) arms.push(track.value);
      }
    } else continue;
    consumed.add(part);
  }
  return { success: true, value: { arms, contacts, consumed } };
}
