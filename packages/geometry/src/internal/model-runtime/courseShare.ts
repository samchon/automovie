import type { AutoMovieModelSpace } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations/powBinary64";

export function courseShare(
  index: number,
  count: number,
  mode: AutoMovieModelSpace = "between",
): number {
  if (typeof mode === "object") {
    if (mode.octave <= 0)
      throw new RangeError("An octave needs a positive step count");
    return 1 - powBinary64(2, -index / mode.octave);
  }
  switch (mode) {
    case "start":
      return index / count;
    case "around":
      return (index + 0.5) / count;
    case "evenly":
      return (index + 1) / (count + 1);
    case "between":
      return count === 1 ? 0.5 : index / (count - 1);
  }
}
