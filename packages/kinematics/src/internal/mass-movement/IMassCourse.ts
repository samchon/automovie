import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWant } from "./IMassWant";

/** What is asked of the common mass of one group, in level axes. */
export interface IMassCourse {
  /** In their order, without a gap. At least one. */
  readonly stretches: readonly IMassStretch[];

  readonly start: IMassPoint;

  /** `null` where nothing is asked of the end. */
  readonly end: IMassPoint | null;

  /** In the order of the wishes. */
  readonly wants: readonly IMassWant[];

  /** The way that the bodies' own movement gives the mass, in world axes, or `null`. */
  readonly base: IAutoMovieStagedCurve | null;
}
