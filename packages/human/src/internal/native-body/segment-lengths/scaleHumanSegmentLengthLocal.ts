import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1SegmentLengths,
} from "@automovie/interface";

import type { IHumanExtremityAxes } from "./IHumanExtremityAxes";
import type { IHumanSegmentLengthSpec } from "./IHumanSegmentLengthSpec";
import { prepareHumanSegmentScale } from "./prepareHumanSegmentScale";

/**
 * Scale a named segment-local datum according to target segment lengths and
 * an injected reference specification.
 *
 * Anatomical basis (`Derived` + `Source`):
 * - Hand and foot datums spread linearly in their metacarpal / sole planes.
 * - `axisCrown` scales vertically along the cranial vault axis by `headHeight`.
 * - Distal digit pad endpoints (`<digit>End` on `*.distal`) scale by their
 *   distal phalanx ratio (fingers) or foot length ratio (toes).
 * - All other datums remain invariant in their owning segment frames.
 */
export function scaleHumanSegmentLengthLocal(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  reference: IAutoMovieHumanF1SegmentLengths.IFields,
  name: string,
  spec: IHumanSegmentLengthSpec,
  axes?: IHumanExtremityAxes,
): AutoMovieVector3Tuple {
  return prepareHumanSegmentScale(fields, reference, spec, axes).local(name);
}
