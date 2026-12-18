import type {
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IHumanPartRefusal } from "./IHumanPartRefusal";

/**
 * Refuse two parts that end the motion on different bases.
 *
 * A part's `ends` is the base the body is on when that part ends. Only a part
 * still running at the motion's end ends the motion, so a push or a flight that
 * a landing follows within the same action leaves its base to the landing. A
 * part without tracks has no end of its own and is taken to run to the end; a
 * part with only base postures runs to no end of its own.
 *
 * @param parts The parts after the base, in order.
 * @param end The motion's end, seconds on its clock.
 */
export function admitHumanBases(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  end: number,
): IHumanPartRefusal | undefined {
  let base: string | undefined;
  for (const [i, part] of parts.entries()) {
    if (part.ends === undefined || !reaches(part, end)) continue;
    const ended: string = JSON.stringify(part.ends);
    if (base !== undefined && ended !== base)
      return { part: i + 1, finding: toHumanMotionError({
        kind: "parameter",
        axis: `parts[${i}].ends`,
        value: part.ends,
        reason: `two parts end the motion on different bases, ${base} and ${ended}`,
        fix: "end the motion on one base, or set the body down in a motion of its own",
      }) };
    base = ended;
  }
  return undefined;
}

/**
 * Whether a part runs to the motion's end.
 *
 * A posture read as a base (`over: false`) lies under the parts after it, so a
 * takeoff's released pose held to the end leaves the end to what lands over it.
 */
function reaches(part: IAutoMovieMotionHumanPreparedPart, end: number): boolean {
  if (part.tracks.length === 0) return true;
  let last: number = -Infinity;
  for (const track of part.tracks)
    if (!(track.type === "posture" && !track.over) && track.end > last) last = track.end;
  return last >= end;
}
