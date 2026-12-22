import type { AutoMovieHumanoidBone, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IBodyTerms } from "../body-solve/IBodyTerms";
import type { ITravelPose } from "../human-travel/ITravelPose";

export interface ISupportTrack {
  /** What single contacts of the list leave open, by the contact itself. The others are held where `at` puts them. */
  readonly terms?: ReadonlyMap<Reader.IContact, IBodyTerms>;
  /** Parts that no limb ends at and that belong somewhere: a seat, a forehead, a look. */
  readonly pins?: readonly IBodyPin[];
  /** Film seconds in which the author lets the body lose its balance, or something else carries it. */
  readonly unbalanced?: readonly Reader.IAction["interval"][];
  /** Validated ballistic intervals in film seconds, before clipping to playback. */
  readonly airborne?: readonly Reader.IAction["interval"][];
  readonly contacts: readonly Reader.IContact[];
  readonly footfalls: readonly Reader.IFootfall[];
  readonly knots: readonly number[];
  /** World speed bound in m/s for a solid of the given radius about the bone origin. */
  footSpeed?(bone: AutoMovieHumanoidBone, radius: number, start: number, end: number): number | null;
  at(second: number, left: boolean): ITravelPose;
}
