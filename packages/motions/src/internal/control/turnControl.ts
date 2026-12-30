import type {
  IAutoMovieStagingGroup,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

import type { AutoMovieMotionControl } from "../../primitives/pose/AutoMovieMotionControl";
import { isMoment } from "../statement/isMoment";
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
  // An absolute clock accepts literal seconds only. Anchor deferred seconds to zero.
  const origin: IAutoMovieStagingInstant[] = typeof start === "number" || isMoment(start) ? [] : [
    stated({ type: "instant" as const, id: "origin", location, at: { type: "second" as const, second: 0 } }),
  ];
  const begin: IAutoMovieStagingInstant = stated({
    type: "instant" as const,
    id: "begin",
    location,
    ...(typeof start === "number"
      ? { at: { type: "second" as const, second: start } }
      : isMoment(start)
        ? { bounds: [{ after: start, least: 0, most: 0 }] }
        : { bounds: [{ after: at("origin"), least: start, most: start }] }),
  });
  return stated({
    type: "group" as const,
    id,
    location,
    label,
    statements: [...origin, begin],
    run: {
      id: "turn",
      body,
      of: control,
      begin: "begin",
      end: "end",
      from,
      to,
      duration,
      ...(input.ramp === undefined ? {} : {
        ramp: { seconds: input.ramp, share: input.rampShare },
      }),
    },
  });
}
