import type {
  IAutoMovieNumberSum,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInstant,
  IAutoMovieStagingKeys,
} from "@automovie/interface";

import type { AutoMovieMotionControl } from "../../primitives/pose/AutoMovieMotionControl";
import { labelled } from "../statement/labelled";
import { stated } from "../statement/stated";
import { sum } from "../statement/sum";

const { at, label } = labelled("Control");

/**
 * Build a scoped staging group for one linear control turn over `[begin, end)`.
 *
 * Publishes `begin` and `end` directly under `input.id` so a subsequent turn or timed attachment
 * can reference `{ type: "instant", id: `${input.id}/end` }`.
 */
export function turnControl(
  input: AutoMovieMotionControl.ITurn,
): IAutoMovieStagingGroup {
  const { id, location, body, control, from, to, start, duration } = input;
  const begin: IAutoMovieStagingInstant = stated({
    type: "instant" as const,
    id: "begin",
    location,
    ...(typeof start === "number"
      ? { at: { type: "second" as const, second: start } }
      : { bounds: [{ after: start, least: 0, most: 0 }] }),
  });
  const end: IAutoMovieStagingInstant = stated({
    type: "instant" as const,
    id: "end",
    location,
    bounds: [{ after: at("begin"), least: duration, most: duration }],
  });
  // Match the signed secant at both ends of the straight span. Start and finish at
  // rest so adjacent turns can reverse without an instantaneous velocity jump.
  // The reference panel takes 0.1 s to reach its speed limit (720 / 7200).
  // Reserve at least half the turn for the straight span even for a short cue.
  const ramp = sum({ value: { type: "least", terms: [{ value: 0.1 }, { value: duration, factor: 0.25 }] } });
  const rate: IAutoMovieNumberSum = {
    type: "sum",
    terms: [{ value: to }, { value: from, factor: -1 }],
    by: [{ terms: [{ value: duration }], power: -1 }],
  };
  const advance = sum({ value: rate, factor: ramp });
  const keys: IAutoMovieStagingKeys = stated({
    type: "keys" as const,
    id: "turn",
    location,
    body,
    pace: { type: "keyed" as const },
    keys: [
      { at: at("begin"), values: [{ of: control, value: from, rate: 0 }] },
      { at: at("begin", ramp), values: [{ of: control, value: sum(from, advance), rate }] },
      { at: at("end", sum({ value: ramp, factor: -1 })), values: [{ of: control, value: sum(to, { value: advance, factor: -1 }), rate }] },
      { at: at("end"), values: [{ of: control, value: to, rate: 0 }] },
    ],
  });
  return stated({
    type: "group" as const,
    id,
    location,
    label,
    statements: [begin, end, keys],
  });
}
