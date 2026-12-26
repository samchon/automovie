import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import { HUMAN_MEDIAN_CORNER } from "./HUMAN_MEDIAN_CORNER";
import type { IHumanLimbForm } from "./IHumanLimbForm";

/** Beyond this many widths beside a corner less than a fiftieth of it is left. */
const WIDTHS: number = 2;

/**
 * Where the loft of a trunk turns along its length: on the corners of its median, as the throat meets the breastbone and the
 * nape the back. A smooth loft would sink under the skin beside them.
 *
 * @param places Places of the sketches. A corner without a sketch of its own is left out.
 * @param half Points of half a sketch, evenly from the back to the front. The other half returns in the mirror.
 */
export function turnHumanMedian(
  stations: IHumanLimbForm["stations"], places: readonly number[], half: number,
): NonNullable<AutoMovieGeometryLoftAssembly.ISketch["turns"]> {
  const last: number = half - 1;
  const reach: number = Math.floor(WIDTHS * HUMAN_MEDIAN_CORNER.width * last / 180);
  return stations.flatMap(({ place, corner }) => {
    const row: number = places.indexOf(place);
    if (!corner || row < 0) return [];
    const median: number = corner === "front" ? last : 0;
    return [{ row, points: Array.from({ length: 2 * reach + 1 }, (_, i) => (median + i - reach + 2 * last) % (2 * last)) }];
  });
}
