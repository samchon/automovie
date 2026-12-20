import { AutoMovieCoreViewChain } from "@automovie/core";
import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicRecentre,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicSectionChain } from "../conic-section/humanConicSectionChain";

/**
 * The phase about the new origin of the skin point that stands at `phase` about the base path point, at one station: the chart map
 * every address given in the family's chart goes through.
 */
export function humanConicRecentrePhase(
  family: IAutoMovieHumanConicRecentre.IFields,
  line: IAutoMovieHumanConicRecentre.ILine,
  station: number,
  phase: number,
): number {
  const values: number[] = family.values.map((row: readonly number[]): number =>
    AutoMovieGeometryNaturalSpline.evaluate(
      AutoMovieGeometryNaturalSpline.create(family.knots, row),
      station,
    ),
  );
  const section: IAutoMovieViewChain.ISection =
    humanConicSectionChain(values, family.layout);
  if (section.fault !== null)
    throw new Error(
      "recentre: the base section at " +
        station +
        " is not admitted: " +
        section.fault,
    );
  const r: number = AutoMovieCoreViewChain.radius(section, phase);
  const [cu, cv] = [
    AutoMovieGeometryNaturalSpline.evaluate(
      AutoMovieGeometryNaturalSpline.create(family.knots, line.u),
      station,
    ),
    AutoMovieGeometryNaturalSpline.evaluate(
      AutoMovieGeometryNaturalSpline.create(family.knots, line.v),
      station,
    ),
  ];
  const angle: number = Math.atan2(
    r * Math.sin(phase) - cv,
    r * Math.cos(phase) - cu,
  );
  return angle < 0 ? angle + 2 * Math.PI : angle;
}
