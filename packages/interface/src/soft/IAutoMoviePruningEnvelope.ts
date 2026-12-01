import type { IAutoMoviePruningEnvelopeBox } from "./IAutoMoviePruningEnvelopeBox";
import type { IAutoMoviePruningEnvelopeNone } from "./IAutoMoviePruningEnvelopeNone";
import type { IAutoMoviePruningEnvelopeSphere } from "./IAutoMoviePruningEnvelopeSphere";

/**
 * The volume a plant is kept inside.
 *
 * A branch whose base is outside is not grown; an analytic exit before its
 * endpoint cuts the centreline, and children whose emergence lies beyond that
 * cut are omitted. Direct-square and quadratic arithmetic retain binary64
 * overflow and cancellation limits. This changes the shared derived structure
 * rather than applying renderer-only clipping. Installation admission reads its
 * canopy bounds; quantity take-off currently does not measure planting.
 */
export type IAutoMoviePruningEnvelope =
  | IAutoMoviePruningEnvelopeNone
  | IAutoMoviePruningEnvelopeBox
  | IAutoMoviePruningEnvelopeSphere;
