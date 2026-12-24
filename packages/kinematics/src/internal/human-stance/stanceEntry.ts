import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieMotionHumanSupport as Support,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { stepWindows } from "../human-step-over/stepWindows";
import type { IStanceClock } from "./IStanceClock";

// Read the incoming limit of the played prefix, as prepareSupport does.
// The internal action still carries the uncut clock.
export function stanceEntry(
  previous: readonly IHumanAction[],
  performer: string,
  start: number,
): IStanceClock.Entry | undefined {
  for (let i: number = previous.length - 1; i >= 0; --i) {
    const action: IHumanAction = previous[i]!;
    const { row, parts, travel, travelOffset = 0, step, climb } = action;
    const stop: number = row.interval.end;
    if (
      row.performer !== performer ||
      row.overlay !== null ||
      stop > start ||
      stop <= row.entry
    )
      continue;
    const feet: Map<Support.Part, Contact> = standing();
    if (climb) {
      if (stop < row.entry + climb.arrival)
        for (const swing of climb.steps)
          if (row.entry + swing.leave < stop && stop <= row.entry + swing.touch)
            feet.delete(`${swing.side}Foot`);
      return feet;
    }
    if (travel) {
      const at = (t: number): number => row.entry + (travelOffset + t);
      if (stop < at(travel.seconds))
        for (const fall of travel.footfalls)
          if (at(fall.leave) < stop && stop <= at(fall.time))
            feet.delete(`${fall.side}Foot`);
      return feet;
    }
    if (step) {
      const swings: ReturnType<typeof stepWindows> = stepWindows(step, row);
      if (!swings) return undefined;
      if (stop < swings.trail.touch)
        for (const { side, leave, touch } of [swings.lead, swings.trail])
          if (leave < stop && stop <= touch) feet.delete(`${side}Foot`);
      return feet;
    }
    const times: Map<string, number> = new Map(
      row.instants.map((item) => [item.name, item.filmSecond]),
    );
    const time = (key: string): number => times.get(key) ?? NaN;
    const covers = (a?: string, b?: string): boolean =>
      (a === undefined ||
        time(a) < stop) &&
        (b === undefined ||
        stop <= time(b));
    if (action.aerial) {
      const land = parts.find((p) => p.type === "flightLand");
      if (!land || !covers(land.props.time)) return undefined;
      const side = land.props.feet ?? "both";
      if (side === "left" || side === "right")
        feet.delete(side === "left" ? "rightFoot" : "leftFoot");
      else if (side !== "both") return undefined;
      return feet;
    }
    const base = parts.find(
      (p) => p.type === "support" || p.type === "footwork",
    );
    if (base?.type === "footwork") {
      let last: number = time(base.props.start);
      for (const step of base.props.steps) {
        const leave: number = step.leave === undefined
          ? last
          : time(step.leave);
        last = time(step.time);
        if (step.stay !== undefined && leave < stop) return undefined;
        if (leave < stop && stop <= last && !step.slide)
          feet.delete(`${step.side}Foot`);
        if (last < stop) feet.set(`${step.side}Foot`, {
          effector: { type: "foot", side: step.side, point: step.point ?? "ball" },
        });
      }
      return feet;
    }
    if (base) {
      const { stances, contacts, flights } = base.props;
      if (flights?.some((flight) => covers(flight.start, flight.end)))
        return undefined;
      const held: readonly Contact[] = stances
        ? (stances.find((s, j) => covers(s.time, stances[j + 1]?.time))?.contacts ?? [])
        : contacts.filter((c) => covers(c.start, c.end));
      if (!held.length) {
        if (stances ? stances.length && time(stances[0]!.time) >= stop :
          contacts.every((c) => c.start !== undefined && time(c.start) >= stop)) continue;
        return undefined;
      }
      const entry: Map<Support.Part, Contact> = new Map();
      for (const { effector, target, kind } of held) {
        const part: Support.Part | undefined = partOf(effector);
        if (!part || (kind && kind !== "bear")) return undefined;
        // A relative target of the prior action has already moved into
        // place. Pin the entered site instead of applying that offset again.
        const fixed = target && ("kind" in target
          ? target.kind === "prop" || (target.kind === "point" && target.frame === "world")
          : target.type === "world" || (target.type === "proportional" && "minimumJerk" in base.props));
        entry.set(part, { effector, target: fixed ? target : undefined, kind });
      }
      return entry;
    }
    if (parts.some((p) => p.type === "stand")) return feet;
    if (parts.some((p) => p.type === "entered" && p.props.releaseArm ||
        p.type === "contact" && p.props.kind !== "strike" && covers(p.props.start, p.props.end)))
      return undefined;
    if (
      parts.some((p) => p.type === "entered" || p.type === "enteredStanding" || p.type === "standingEntry")
    )
      continue;
    return undefined;
  }
  return standing();
}

type Contact = Base.ISupportContact<string>;

function standing(): Map<Support.Part, Contact> {
  return new Map<Support.Part, Contact>([
    ["leftFoot", { effector: { type: "foot", side: "left", point: "ball" } }],
    ["rightFoot", { effector: { type: "foot", side: "right", point: "ball" } }],
  ]);
}

function partOf(effector: Base.ISupportEffector): Support.Part | undefined {
  switch (effector.type) {
    case "foot":
      return `${effector.side}Foot`;
    case "hand":
      return `${effector.side}Hand`;
    case "knee":
      return `${effector.side}Knee`;
    case "pelvis":
      return !effector.point || effector.point === "seat" ? "seat" : undefined;
    case "back":
      return "back";
    case "chest":
      return "front";
    case "elbow":
    case "forearm":
    case "head":
    case "held":
    case "implied":
    case "region":
    case "shin":
    case "worn":
      return undefined;
  }
}
