import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IHold } from "./IHold";

/**
 * End the custody of what a launch sends off.
 *
 * @param close Ends the hold of a hand that opens, up to the instant it catches the prop again.
 * @param leave Lets a prop go from the point of an implement that stays in the hands.
 */
export function prepareLaunchRelease(
  context: ICustodyAction,
  request: Extract<IHumanAction.Part, { type: "custodyLaunch" }>["props"],
  held: ReadonlyMap<string, IHold>,
  close: (hold: IHold, time: number, caught?: number) => void,
  leave: (prop: string, time: number, seat: { readonly prop: string; readonly site: string }) =>
    IAutoMovieResult<null, IAutoMovieCompilerFinding, null>,
):IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { row, times } = context;
  const { prop, sides, holding, start, aim } = request;
  const time = times.get(request.time);
  if (time === undefined || time < row.interval.start)
    return motionFailure("motion.custody", "timing", request.time,
      "a release instant on the action clock", "The launch has no covered release.");
  if (time > row.interval.end) return { success: true, value: null };
  if (!sides.length || new Set(sides).size !== sides.length)
    return motionFailure("motion.custody", "parameter", row.action,
      "distinct releasing hands", "The launch has no hands or repeats one hand.");
  if (request.from) {
    const { prop: implement, point } = request.from;
    if (prop === undefined || aim.type === "rebound")
      return motionFailure("motion.custody", "parameter", row.action, "one named prop that leaves its implement for good",
        "The launch from an implement names no prop or takes it back.", [prop === undefined ? "prop" : "aim"]);
    const hold: IHold | undefined = held.get(implement);
    if (hold?.performer !== row.performer || !sides.every((side) =>
      hold.grips.some((grip) => grip.side === side && grip.start < time && time <= grip.end)))
      return motionFailure("motion.custody", "conflict", implement, "an implement in every releasing hand",
        "The releasing hands do not hold the implement at the release.", ["from", "prop"]);
    if (held.has(prop))
      return motionFailure("motion.custody", "conflict", prop, "a prop that rests on the implement",
        "A hand still holds the prop that is to leave the implement.", ["prop"]);
    const left = leave(prop, time, { prop: implement, site: point });
    if (left.success) hold.requiredUntil = Math.max(hold.requiredUntil, time);
    return left;
  }
  if (prop === undefined && !holding && aim.type !== "inherit") return { success: true, value: null };
  const entry = start === undefined ? row.entry : times.get(start);
  if (entry === undefined || entry < row.entry || entry >= time)
    return motionFailure("motion.custody", "timing", start ?? row.action,
      "an earlier grip within this action", "The named returning grip does not precede release.");
  const caught = aim.type === "rebound" && aim.time !== undefined ? times.get(aim.time) : undefined;
  if (aim.type === "rebound") {
    if (caught !== undefined && time < caught && caught <= row.interval.end &&
        prop !== undefined && sides.length === 1) {
      // Covered single-hand rebound registration.
    } else return motionFailure("motion.custody", "timing", aim.time ?? row.action,
      "one prop returning to one hand after release", "The return has no distinct covered registration.");
  }
  const releases: IHold[] = [];
  for (const hold of held.values()) {
    if (hold.performer !== row.performer || (prop !== undefined && hold.prop !== prop)) continue;
    const hands = hold.grips.filter((g) => sides.includes(g.side) && (start === undefined ? g.start <= entry : g.start === entry) && g.end >= (caught ?? time));
    if (!hands.length) continue;
    if (hands.length !== hold.grips.length || (!holding && prop !== undefined && hands.length !== sides.length))
      return motionFailure("motion.custody", "conflict", hold.prop,
        "all and only the holding hands", "The requested release disagrees with the active grips.");
    if (hands.some((g) => g.start >= time) || (hold.paths.at(-1)?.stop ?? row.entry) > time)
      return motionFailure("motion.custody", "timing", hold.prop,
        "an incoming grip before release", "The release precedes the end of a move or the grip has no left limit.");
    releases.push(hold);
  }
  if (prop !== undefined && !holding && !releases.length)
    return motionFailure("motion.custody", "reference", prop,
      "the named prop held at entry", "No releasing hand has custody of this prop.");
  // A single transition per prop. The flight service alone emits the interaction.
  for (const hold of releases) close(hold, time, caught);
  return { success: true, value: null };
}
