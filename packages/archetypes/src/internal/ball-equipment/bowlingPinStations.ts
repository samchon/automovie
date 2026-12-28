import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BOWLING_PIN_PROFILE } from "./BOWLING_PIN_PROFILE";

type Size = Exclude<AutoMovieArchetypeBowlingPin.Dimension, "mass">;
type Measure<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** Transfer the listed stations to the author's base, belly, neck and head, up to the crown. */
export function bowlingPinStations<D extends string>(
  size: Readonly<Record<Size, Measure<D>>>,
) {
  const half = (value: Measure<D>): Measure<D> =>
    typeof value === "number" ? value * 0.5 : scaled(0.5, value);
  const radius = half(size.headDiameter);
  const middle = typeof size.height === "number" && typeof radius === "number"
    ? size.height - radius
    : difference(size.height, radius);
  const heights = [0, size.bellyHeight, size.neckHeight, middle];
  const diameters = [size.baseDiameter, size.bellyDiameter, size.neckDiameter, size.headDiameter];
  const between = (values: readonly Measure<D>[], from: number, share: number): Measure<D> => {
    const low = values[from]!;
    if (share === 0) return low;
    const high = values[from + 1]!;
    if (share === 1) return high;
    if (typeof low === "number" && typeof high === "number")
      return (1 - share) * low + share * high;
    if (low === 0) return scaled(share, high);
    return sum(scaled(1 - share, low), scaled(share, high));
  };
  const stations = BOWLING_PIN_PROFILE.map(({ from, rise, across }) => ({
    y: between(heights, from, rise),
    outer: half(between(diameters, from, across)),
  }));
  stations.push({ y: middle, outer: radius });
  return { stations, middle, radius };
}
