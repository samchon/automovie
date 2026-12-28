import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";


import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentOutline } from "./IGarmentOutline";
import type { IGarmentSection } from "./IGarmentSection";

/** Take the outline of a section that is moved out from the body. */
export function outlineGarmentSection(
  { centre, radii }: IGarmentSection,
  offset: number,
): IGarmentOutline {
  const corners = Array.from(
    radii,
    (radius, lane): readonly [number, number] => {
      const angle: number = 2 * Math.PI * lane / GARMENT_LANES;
      return [
        centre[0] + (radius + offset) * cosBinary64(angle),
        centre[1] + (radius + offset) * sinBinary64(angle),
      ];
    },
  );
  const cumulative: Float64Array = new Float64Array(GARMENT_LANES + 1);
  for (let lane: number = 0; lane < GARMENT_LANES; ++lane) {
    const [p, q] = [corners[lane]!, corners[(lane + 1) % GARMENT_LANES]!];
    cumulative[lane +
      1] =
      cumulative[lane]! + hypotBinary64(q[0] - p[0], q[1] - p[1]);
  }
  return { corners, cumulative };
}
