import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IHold } from "./IHold";

export function prepareLaunchRelease(
  context: ICustodyAction,
  request: Extract<IHumanAction.Part, { type: "custodyLaunch" }>["props"],
  held: ReadonlyMap<string, IHold>,
  close: (hold: IHold, time: number) => void,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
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
  if (request.from || start !== undefined || aim.type === "rebound")
    return motionFailure("motion.custody", "service", row.action,
      "a direct release from an entered grip", "A launcher or rebound requires a separate contact history.");
  if (prop === undefined && !holding && aim.type !== "inherit") return { success: true, value: null };
  const releases: IHold[] = [];
  for (const hold of held.values()) {
    if (hold.performer !== row.performer || (prop !== undefined && hold.prop !== prop)) continue;
    const hands = hold.grips.filter((g) => sides.includes(g.side) && g.start <= row.entry && g.end >= time);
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
  for (const hold of releases) close(hold, time);
  return { success: true, value: null };
}
