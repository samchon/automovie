import type { IShape } from "./IShape";
import type { Variant } from "./human-crab-walk-shapes/Variant";

/**
 * The trunk and the head over the supports, plain and in a full backbend.
 */
export const HUMAN_CRAB_WALK_SHAPES: Readonly<Record<Variant, IShape>> = {
  plain: { pitch: -70, arch: 0, neck: 25 },
  backbend: { pitch: -95, arch: 70, neck: -45 },
};
