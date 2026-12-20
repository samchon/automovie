import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { at } from "../engineViewParameter/at";
import { contains } from "../engineViewParameter/contains";
import { jet } from "../engineViewParameter/jet";
import { jetRepresentable } from "../engineViewParameter/jetRepresentable";
import { parameterJetTerms } from "../engineViewParameter/parameterJetTerms";
import type { IOutlineStation } from "./IOutlineStation";

/** Return null outside the source domain, before evaluating any spline. */
export function readOutlineStation(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): IOutlineStation | null {
  if (!contains(parameter, station)) return null;
  const x: number = at(parameter, station);
  const terms: ReturnType<typeof parameterJetTerms> = parameterJetTerms(
    parameter,
    station,
  );
  const change: [number, number] | null = jet(parameter, station, terms);
  const representable: boolean = change !== null && jetRepresentable(parameter, station, terms) &&
    AutoMovieGeometryMath.fitsBinary64Product(change[0], change[0]);
  // The slope multiplies both derivatives of the map. The larger magnitude
  // gives the tighter binary64 product bound. A zero factor has no limit.
  const factor: number = representable
    ? Math.max(Math.abs(change![0]), Math.abs(change![1]))
    : 0;
  const square: number = representable ? change![0] * change![0] : 0;
  return {
    parameter,
    x,
    change,
    representable,
    slopeLimit: factor === 0 ? Infinity : Number.MAX_VALUE / factor,
    curvatureLimit: square === 0 ? Infinity : Number.MAX_VALUE / square,
    span: -1,
  };
}
