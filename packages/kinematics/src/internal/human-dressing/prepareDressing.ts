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
import { prepareWearTransfer } from "./prepareWearTransfer";

export function prepareDressing(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  held?: ReadonlyMap<string, IHold>,
): IAutoMovieResult<IDressingPlan, IAutoMovieCompilerFinding, null> {
  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  const custody: Reader.ICustody[] = [...(context.custody ?? [])];
  const bearings: Map<Reader.ICustody, number> = new Map();
  const consumed: Set<IHumanAction.Part> = new Set();
  const errors: IAutoMovieCompilerFinding[] = [];
  const actions = (snapshot.timing.humans ?? []).filter(({ row }) => context.actors.has(row.performer))
    .sort((a, b) => a.row.entry - b.row.entry);
  for (const { row, parts } of actions) for (const [index, part] of parts.entries()) {
    const path = ["performers", row.performer, "actions", row.action, "parts", index, "props"];
    switch (part.type) {
      case "handFasten":
        errors.push(...motionFailure("motion.dressing", "service", part.props.fastener.type,
          "opposed contact surfaces and a driven fastening mechanism",
          "Rigid site frames cannot establish a pinch or change the closure.", [...path, "fastener"]).errors);
        break;
      case "handSeparatingZip":
        errors.push(...motionFailure("motion.dressing", "service", part.props.dock,
          "two bound sliders, stops and a retainer guide",
          "The pin seating and slider engagement have no measured mechanism state.", [...path, "dock"]).errors);
        break;
      case "reachThread":
        errors.push(...motionFailure("motion.dressing", "service", part.props.opening,
          "a resolved opening trajectory and clearance throughout passage",
          "The garment rim and limb passage have no material clearance certificate.", [...path, "opening"]).errors);
        break;
      case "reachOverHead":
        errors.push(...motionFailure("motion.dressing", "service", part.props.prop,
          "measured grip frames and a clear course around the head",
          "The opening and swept head clearance cannot be established from rigid sites.", [...path, "prop"]).errors);
        break;
      case "custodyPlace":
      case "gripOn": {
        const target = part.type === "custodyPlace" ? part.props.target : part.props.place?.target;
        if (target?.type !== "wear") continue;
        const result = prepareWearTransfer(context, row, part, custody, held);
        if (!result.success) {
          for (const error of result.errors) errors.push({ ...error, segments: [...path, ...error.segments] });
          continue;
        }
        const { previous, pickup, worn, grip, bearing } = result.value;
        const end: number = pickup?.interval.start ?? worn.interval.start;
        custody[custody.indexOf(previous)] = { ...previous, interval: { start: previous.interval.start, end } };
        const prior = bearings.get(previous);
        if (prior !== undefined) contacts[prior] = { ...contacts[prior]!, end };
        if (pickup) custody.push(pickup);
        if (grip) contacts.push(grip);
        custody.push(worn);
        bearings.set(worn, contacts.length);
        contacts.push(bearing);
        arms.push(...result.value.arms);
        consumed.add(part);
        break;
      }
    }
  }
  return errors.length ? { success: false, value: null, errors } :
    { success: true, value: { arms, contacts, consumed, custody } };
}
