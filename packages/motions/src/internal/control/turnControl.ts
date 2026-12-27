import type {
  IAutoMovieStagingGroup,
  IAutoMovieStagingInstant,
  IAutoMovieStagingKeys,
} from "@automovie/interface";

import type { AutoMovieMotionControl } from "../../primitives/pose/AutoMovieMotionControl";
import { labelled } from "../statement/labelled";
import { stated } from "../statement/stated";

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
  const keys: IAutoMovieStagingKeys = stated({
    type: "keys" as const,
    id: "turn",
    location,
    body,
    pace: { type: "keyed" as const },
    keys: [
      { at: at("begin"), values: [{ of: control, value: from }] },
      { at: at("end"), values: [{ of: control, value: to }] },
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
