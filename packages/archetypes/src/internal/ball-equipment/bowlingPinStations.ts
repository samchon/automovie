import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BOWLING_PIN_FIGURES as listed } from "./BOWLING_PIN_FIGURES";
import { BOWLING_PIN_PROFILE } from "./BOWLING_PIN_PROFILE";

type Size = Exclude<AutoMovieArchetypeBowlingPin.Dimension, "mass">;
type Measure<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** Transfer the listed stations to the author's base, belly, neck and head, up to the crown. */
export function bowlingPinStations<D extends string>(
  size: Readonly<Record<Size, Measure<D>>>,
) {
  const half = (value: Measure<D>): Measure<D> =>
    scaled(0.5, value);
  const radius = half(size.headDiameter);
  const middle = difference(size.height, radius);
  const heights = [0, size.bellyHeight, size.neckHeight, middle];
  const diameters = [size.baseDiameter, size.bellyDiameter, size.neckDiameter, size.headDiameter];
  const referenceHeights = [
    0, listed.bellyHeight, listed.neckHeight, difference<D>(listed.height, half(listed.headDiameter)),
  ];
  const referenceDiameters = [
    listed.baseDiameter, listed.bellyDiameter, listed.neckDiameter, listed.headDiameter,
  ];
  const between = (
    values: readonly Measure<D>[],
    reference: readonly Measure<D>[],
    from: number,
    inches: number,
  ): Measure<D> => {
    const low = values[from]!;
    const high = values[from + 1]!;
    // The last diameter extends beyond the crown. Keep its full share.
    const share = quotient<D>(
      difference<D>(scaled<D>(inches, AutoMovieArchetypeUnits.INCH), reference[from]!),
      difference<D>(reference[from + 1]!, reference[from]!),
    );
    return sum<D>(scaled<D>(difference<D>(1, share), low), scaled<D>(share, high));
  };
  const stations = BOWLING_PIN_PROFILE.flatMap((run, from) =>
    run.map(([height, diameter], index) => ({
      y: index === 0 ? heights[from]! : between(heights, referenceHeights, from, height),
      outer: half(index === 0 ? diameters[from]! : between(diameters, referenceDiameters, from, diameter)),
    })),
  );
  stations.push({ y: middle, outer: radius });
  return { stations, middle, radius };
}
