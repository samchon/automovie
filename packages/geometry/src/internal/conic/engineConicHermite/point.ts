
import type { Located } from "./Located";
import { locateReading } from "./locateReading";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

/** Read the projective point of an admitted ray, without full geometry. */
export function point(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): readonly [number, number] | null {
  const selected: Located | null = locateReading(patch, angle);
  return selected !== null ? selected.reading.point : null;
}
