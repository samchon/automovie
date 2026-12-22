import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ISwingClock } from "./ISwingClock";

/** Read when a swing opens, when the weight takes it over and when it ends. */
export function swingWindow(
  { props }: Extract<IHumanAction.Part, { type: "swing" }>,
  { drawn }: ISwingClock,
  instants: readonly Reader.IAnchor[],
): IAutoMovieResult<{ readonly opens: number; readonly frees: number; readonly ends: number }, Registry.IRelative<string>, null> {
  const times: ReadonlyMap<string, number> = new Map(instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const opens = times.get("start"), closes = times.get("end");
  const frees = times.get(props.start), ends = times.get(props.end);
  const fail = (field: string, reason: string) =>
    motionFailure("motion.swing", "timing", props[field === "end" ? "end" : "start"], "a swing on the whole action", reason, ["props", field]);
  if (opens === undefined || closes === undefined || frees === undefined || ends === undefined ||
      !(opens <= frees && frees < ends && ends <= closes))
    return fail("start", "The swing needs an ordered start and end on this clock.");
  if (drawn !== frees > opens)
    return fail("draw", drawn ? "The draw needs seconds of its own before the free swing."
      : "Nothing holds the body between its entry and the free swing. Draw it to the turning point.");
  if (ends < closes && !props.release)
    return fail("end", "The hands hold on, so the body swings until the action ends.");
  return { success: true, value: { opens, frees, ends } };
}
