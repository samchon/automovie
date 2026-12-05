import type { IShape } from "./IShape";

/**
 * The trunk and the head over the supports, plain and in a full backbend.
 */
export const HUMAN_CRAB_WALK_SHAPES: Readonly<Record<Variant, IShape>> = {
  plain: { pitch: -70, arch: 0, neck: 25 },
  backbend: { pitch: -95, arch: 70, neck: -45 },
};

/**
 * The crawl's two trunk variants.
 */
type Variant = "plain" | "backbend";
