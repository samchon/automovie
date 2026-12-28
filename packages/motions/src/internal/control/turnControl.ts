import type {
  IAutoMovieNumberSum,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInstant,
  IAutoMovieStagingKeys,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { AutoMovieMotionControl } from "../../primitives/pose/AutoMovieMotionControl";
import { isMoment } from "../statement/isMoment";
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
  const end: IAutoMovieStagingInstant = stated({
    type: "instant" as const,
    id: "end",
    location,
    bounds: [{ after: at("begin"), least: duration, most: duration }],
  });
  // Each ramp contributes half its duration at cruise speed. Together
  // they remove one ramp duration from the area under the speed curve.
  const ramp = input.ramp === undefined || input.ramp === 0 ? undefined : sum({
    value: { type: "least", terms: [{ value: input.ramp }, { value: duration, factor: 0.25 }] },
  });
  const rate: IAutoMovieNumberSum<IAutoMovieStagingNumber> = {
    type: "sum",
    terms: [{ value: to }, { value: from, factor: -1 }],
    by: [{ terms: ramp === undefined ? [{ value: duration }] : [{ value: duration }, { value: ramp, factor: -1 }], power: -1 }],
  };
  let points: IAutoMovieStagingKeys["keys"];
  if (ramp === undefined) {
    points = [
      { at: at("begin"), values: [{ of: control, value: from, rate }] },
      { at: at("end"), values: [{ of: control, value: to, rate }] },
    ];
  } else {
    const advance = sum({ value: rate, factor: [ramp, 0.5] });
    points = [
      { at: at("begin"), values: [{ of: control, value: from, rate: 0 }] },
      { at: at("begin", ramp), values: [{ of: control, value: sum(from, advance), rate }] },
      { at: at("end", sum({ value: ramp, factor: -1 })), values: [{ of: control, value: sum(to, { value: advance, factor: -1 }), rate }] },
      { at: at("end"), values: [{ of: control, value: to, rate: 0 }] },
    ];
  }
  const keys: IAutoMovieStagingKeys = stated({
    type: "keys" as const,
    id: "turn",
    location,
    body,
    pace: { type: "keyed" as const },
    keys: points,
  });
  return stated({
    type: "group" as const,
    id,
    location,
    label,
    statements: [...origin, begin, end, keys],
  });
}
