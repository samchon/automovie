import { powBinary64 } from "../../binary64/binary64Operations/powBinary64";
import type { AutoMovieModelSpace } from "@automovie/interface";

/**
 * The share of a length at which one of several places stands.
 *
 * `start` and `between` are `linspace` of NumPy `0532af47d6`
 * (`numpy/_core/function_base.py`) without and with its `endpoint`, and `between`
 * refuses a single place, as `distribute_locations` of build123d `fce780c8c0`
 * (`src/build123d/topology/one_d.py`) does; `around` and `evenly` leave the half
 * and the whole step at each end that `space-around` and `space-evenly` of CSS
 * Box Alignment Level 3 leave. In an `octave` place `i` sounds `2 ** (i / octave)`
 * times as high as the whole length, as `cqt_frequencies` of librosa `af8c839fb1`
 * (`librosa/core/convert.py`) spaces them, and a string sounds as high as it is
 * short.
 *
 * @throws {Error} If a single place is to stand on both ends, or an octave has no
 *   steps.
 */
export function shareModelPlace(
  index: number,
  count: number,
  space: AutoMovieModelSpace = "between",
): number {
  if (typeof space === "object") {
    const { octave } = space;
    if (!(octave > 0 && octave < Infinity))
      throw new Error(`an octave cannot have ${octave} steps`);
    return 1 - powBinary64(2, -index / octave);
  }
  switch (space) {
    case "start":
      return index / count;
    case "between":
      if (count < 2) throw new Error("one copy cannot stand on both ends");
      return index / (count - 1);
    case "around":
      return (index + 0.5) / count;
    case "evenly":
      return (index + 1) / (count + 1);
  }
}
