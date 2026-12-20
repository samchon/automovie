import { AutoMovieCoreGeometry } from "@automovie/core";
import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieViewAxis,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../conic-loft/humanConicLoftAxis";
import { humanConicLoftPhaseCount } from "../conic-loft/humanConicLoftPhaseCount";
import { humanConicLoftReader } from "../conic-loft/humanConicLoftReader";
import { humanConicSectionPrepare } from "../conic-section/humanConicSectionPrepare";
import type { IHumanProbeWall } from "./IHumanProbeWall";

/**
 * Prepare the path, natural-spline fields and uniform phase count for the
 * current probe declaration. The count follows the loft's rule on the widest
 * section, read every millimetre over the family's domain. A family that
 * spaces its phases by turn takes at least as many phases.
 */
export function prepareHumanProbeWall(
  family: IAutoMovieHumanConicLoft.IFamily,
): IHumanProbeWall {
  const axis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(family);
  const read: (station: number) => number[] =
    humanConicLoftReader(family);
  const resolve = humanConicSectionPrepare(family.layout);
  const girthAt = (station: number): number => girth(resolve(read(station)));
  const [first, last]: [number, number] = [
    family.knots[0]!,
    family.knots.at(-1)!,
  ];
  let widest: number = girthAt(last);
  for (let s: number = first; s < last; s += 1)
    widest = Math.max(widest, girthAt(s));
  const count: number = humanConicLoftPhaseCount(family, widest);
  return {
    family,
    axis,
    section: (station: number): IAutoMovieViewChain.ISection =>
      AutoMovieGeometryViewChain.of(resolve(read(station)).input),
    spacing: (station: number): number => girthAt(station) / count,
  };
}

/**
 * Ramanujan's perimeter of the ellipse on a section's half extents, mm, as
 * the loft reads a girth.
 */
function girth(
  chain: IAutoMovieHumanConicSection.IChain,
): number {
  const [a, b]: number[] = [0, 1].map((c: number): number => {
    const values: number[] = chain.input.points.map(
      (p: readonly number[]): number => p[c]!,
    );
    return (Math.max(...values) - Math.min(...values)) / 2;
  });
  return AutoMovieCoreGeometry.ellipsePerimeterRamanujan1(a!, b!);
}
