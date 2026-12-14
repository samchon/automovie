import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { arcAboveMargin } from "../swivel-arcs/arcAboveMargin";
import { fittedSinusoid } from "../swivel-arcs/fittedSinusoid";
import { MARGIN } from "./MARGIN";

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
