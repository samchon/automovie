import { AutoMovieEngineViewSection } from "../../../geometry/AutoMovieEngineViewSection";

import type { CapReading } from "./CapReading";

/*
 * Both sides use their directly represented small weight rather than
 * subtracting a rounded one.
 */
export function blend(value: number, reading: CapReading): number {
  return reading.jet[0] < 0.5
    ? value + reading.jet[0] * (AutoMovieEngineViewSection.ELLIPSE - value)
    : AutoMovieEngineViewSection.ELLIPSE +
        reading.complement * (value - AutoMovieEngineViewSection.ELLIPSE);
}
