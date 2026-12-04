import { AutoMovieEngineNaturalSpline, AutoMovieEngineViewChain } from "@automovie/engine";
import type { IAutoMovieHumanConicRecentre, IAutoMovieViewChain } from "@automovie/interface";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";

export function phase(
  family: IAutoMovieHumanConicRecentre.IFields,
  line: IAutoMovieHumanConicRecentre.ILine,
  station: number,
  phase: number,
): number {
  const values: number[] = family.values.map(
    (row: readonly number[]): number =>
      AutoMovieEngineNaturalSpline.evaluate(
        AutoMovieEngineNaturalSpline.create(family.knots, row),
        station,
      ),
  );
  const section: IAutoMovieViewChain.ISection =
    AutoMovieHumanConicSection.chain(values, family.layout);
  if (section.fault !== null)
    throw new Error(
      "recentre: the base section at " +
        station +
        " is not admitted: " +
        section.fault,
    );
  const r: number = AutoMovieEngineViewChain.radius(section, phase);
  const [cu, cv] = [
    AutoMovieEngineNaturalSpline.evaluate(
      AutoMovieEngineNaturalSpline.create(family.knots, line.u),
      station,
    ),
    AutoMovieEngineNaturalSpline.evaluate(
      AutoMovieEngineNaturalSpline.create(family.knots, line.v),
      station,
    ),
  ];
  const angle: number = Math.atan2(
    r * Math.sin(phase) - cv,
    r * Math.cos(phase) - cu,
  );
  return angle < 0 ? angle + 2 * Math.PI : angle;
}
