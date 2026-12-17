import type { IMet as IHumanPropSweepMet } from "./IMet";
import type { ISpan as IHumanPropSweepSpan } from "./ISpan";

/**
 * The colliders of one person or prop over a sweep.
 */
export type Collide = (
  span: IHumanPropSweepSpan,
) => readonly IHumanPropSweepMet[];
