import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { AutoMovieGeometrySwivelArcsOperations } from "../../operations/AutoMovieGeometrySwivelArcsOperations";
import { MARGIN } from "./MARGIN";

const arcAboveMargin = AutoMovieGeometrySwivelArcsOperations.arcAboveMargin;
const fittedSinusoid = AutoMovieGeometrySwivelArcsOperations.fittedSinusoid;

/*
 * The swivels at which the sinusoid of three readings, at swivels 0, 90 and 180,
 * exceeds the margin.
 */
export function refused(
  readings: readonly number[],
): IAutoMovieSwivelArcs.IArc | "all" | null {
  return arcAboveMargin(
    fittedSinusoid(readings[0]!, readings[1]!, readings[2]!),
    MARGIN,
  );
}
