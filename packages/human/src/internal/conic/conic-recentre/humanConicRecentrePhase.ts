import { AutoMovieEngineNaturalSpline, AutoMovieEngineViewChain } from "@automovie/engine";
import type { IAutoMovieHumanConicRecentre, IAutoMovieViewChain } from "@automovie/interface";
import { humanConicSectionChain } from "../conic-section/humanConicSectionChain";

/**
 * The phase about the new origin of the skin point that stands at `phase` about the base path point, at one station: the chart map
 * every address given in the family's chart goes through.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The point `r(t) (cos t, sin t)` of the base section, less the origin's move, read as a polar angle.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One section read and one `atan2`.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A section the engine does not admit is refused; the angle is returned in [0, 2 pi) with no branch chosen for the caller.
 * @evidence contracts/development/implementation.md#efficient-algorithms One field read per field and one chain preparation.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work Each call serves one address.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one number.
 */
export function humanConicRecentrePhase(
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
    humanConicSectionChain(values, family.layout);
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
