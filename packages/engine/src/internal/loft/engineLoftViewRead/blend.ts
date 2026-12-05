import { AutoMovieEngineViewSection } from "../../../geometry/AutoMovieEngineViewSection";

import type { CapReading } from "./CapReading";

/**
 * Blend a value by a cap reading.
 *
 * Each side uses its directly represented weight.
 */
export function blend(value: number, reading: CapReading): number {
  return reading.jet[0] < 0.5
    ? value + reading.jet[0] * (AutoMovieEngineViewSection.ELLIPSE - value)
    : AutoMovieEngineViewSection.ELLIPSE +
        reading.complement * (value - AutoMovieEngineViewSection.ELLIPSE);
}
