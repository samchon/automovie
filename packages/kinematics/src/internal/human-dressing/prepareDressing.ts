import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHold } from "../human-custody/IHold";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IDressingPlan } from "./IDressingPlan";
import type { IWearTie } from "./IWearTie";
import type { IWearTransfer } from "./IWearTransfer";
import { prepareFastening } from "./prepareFastening";
import { prepareOverHead } from "./prepareOverHead";
import { prepareWearTransfer } from "./prepareWearTransfer";

/** Prepare the hands, contacts and attachments of every act that dresses someone. */
export function prepareDressing(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  held?: ReadonlyMap<string, IHold>,
): IAutoMovieResult<IDressingPlan, IAutoMovieCompilerFinding, null> {
  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  const custody: Reader.ICustody[] = [...(context.custody ?? [])];
  const holds: IHold[] = [];
  const bearings: Map<Reader.ICustody, number> = new Map();
  const ties: Map<Reader.ICustody, IWearTie> = new Map();
  const consumed: Set<IHumanAction.Part> = new Set();
  const errors: IAutoMovieCompilerFinding[] = [];

  function transfer(performer: string, { previous, pickup, joining, tie, worn, bearing, arms: tracks }: IWearTransfer): void {
    const end: number = pickup?.custody.interval.start ?? worn.interval.start;
    custody[custody.indexOf(previous)] = { ...previous, interval: { start: previous.interval.start, end } };
    const prior: number | undefined = bearings.get(previous);
    if (prior !== undefined) contacts[prior] = { ...contacts[prior]!, end };
    // A prop that is taken off again takes its tie along.
    const loosed: IWearTie | undefined = ties.get(previous);
    if (loosed) ties.set(previous, { ...loosed, end });
    if (tie) ties.set(worn, { ...tie, end: worn.interval.end });
    if (pickup) {
      holds.push({ index: custody.length, prop: worn.prop, performer, grips: [pickup.grip], paths: [],
        requiredUntil: pickup.grip.start });
      custody.push(pickup.custody);
    }
    if (joining) contacts.push(joining);
    custody.push(worn);
    bearings.set(worn, contacts.length);
    contacts.push(bearing);
    arms.push(...tracks);
  }

  const actions = (snapshot.timing.humans ?? []).filter(({ row }) => context.actors.has(row.performer))
    .sort((a, b) => a.row.entry - b.row.entry);
  for (const { row, parts } of actions) for (const [index, part] of parts.entries()) {
    const path = ["performers", row.performer, "actions", row.action, "parts", index, "props"];
    const refuse = (found: readonly IAutoMovieCompilerFinding[]): void => {
      for (const error of found) errors.push({ ...error, segments: [...path, ...error.segments] });
    };
    if (part.type === "handFasten") {
      const result = prepareFastening(context, row, part.props);
      if (!result.success) {
        refuse(result.errors);
        continue;
      }
      arms.push(result.value.arm);
      if (result.value.contact) contacts.push(result.value.contact);
      consumed.add(part);
    } else if (part.type === "handSeparatingZip") {
      refuse(motionFailure("motion.dressing", "service", part.props.dock,
        "two bound sliders, stops and a retainer guide",
        "The pin seating and slider engagement have no measured mechanism state.", ["dock"]).errors);
    } else if (part.type === "reachThread") {
      refuse(motionFailure("motion.dressing", "service", part.props.opening,
        "a resolved opening trajectory and clearance throughout passage",
        "The garment rim and limb passage have no material clearance certificate.", ["opening"]).errors);
    } else if (part.type === "reachOverHead" || part.type === "custodyPlace" || part.type === "gripOn") {
      if (part.type !== "reachOverHead" &&
          (part.type === "custodyPlace" ? part.props.target : part.props.place?.target)?.type !== "wear") continue;
      const result = part.type === "reachOverHead" ? prepareOverHead(context, row, part, custody, held)
        : prepareWearTransfer(context, row, part, custody, held);
      if (!result.success) {
        refuse(result.errors);
        continue;
      }
      transfer(row.performer, result.value);
      consumed.add(part);
    }
  }
  return errors.length ? { success: false, value: null, errors } :
    { success: true, value: { arms, contacts, consumed, custody, holds, ties: [...ties.values()] } };
}
