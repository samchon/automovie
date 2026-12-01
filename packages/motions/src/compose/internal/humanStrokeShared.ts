import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanStrokeClock } from "./IHumanStrokeClock";

/*
 * The clock a meeting stroke's roles share: `count` equal cycles over the
 * window, each at the nominal amplitude, no draw read. Two partners pumping
 * one joined contact move as one, so neither performer's scatter applies:
 * every role lays the same cycles over the same film window, read through
 * its phases, and the contact stays shared. Refuses as `clock` does.
 */
export function humanStrokeShared(props: {
  count: number;
  at: number;
  until: number;
  envelope?: "flat" | "sine2";
}): IHumanStrokeClock {
  if (!Number.isInteger(props.count) || props.count < 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: props.count,
      reason:
        "a repeated stroke makes a whole number of cycles, at least one",
      fix: "give a positive whole count",
    });
  if (!(props.until > props.at))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "until",
      value: props.until,
      feasible: {
        kind: "range",
        minimum: props.at,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "a repeated stroke's last cycle ends after its first begins",
      fix: "name an end instant after the start instant",
    });
  const start: number = props.at;
  const end: number = props.until;
  const bounds: number[] = [];
  const amplitudes: number[] = [];
  for (let n: number = 0; n < props.count; ++n) {
    bounds.push(start + ((end - start) * n) / props.count);
    amplitudes.push(
      props.envelope === "sine2"
        ? Math.sin((Math.PI * (n + 0.5)) / props.count) ** 2
        : 1,
    );
  }
  bounds.push(end);
  return { bounds, amplitudes, variations: [] };
}
