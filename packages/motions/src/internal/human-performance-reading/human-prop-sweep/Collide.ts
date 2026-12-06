import type { ISpan as IHumanPropSweepSpan } from "./ISpan";
import type { IMet as IHumanPropSweepMet } from "./IMet";

/**
 * The colliders of one person or prop over a sweep.
 */
export type Collide = (span: IHumanPropSweepSpan) => readonly IHumanPropSweepMet[];
