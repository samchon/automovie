import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import type { prepareBlendHumanJoint } from "../../joint-interpolation/prepareBlendHumanJoint";

/**
 * A joint an overlay takes.
 */
export interface IOwned {
  /** Its bone. */
  bone: AutoMovieHumanoidBone;

  /** The arm whose open contact keeps a hand's bone; none for another bone. */
  arm: AutoMovieHumanLimb | undefined;

  /** Whether its hand holds a prop on past the overlay's end. */
  held: boolean;

  /** Whether the overlay authors its entry. */
  ownsEntry: boolean;

  /** The angles an earlier overlay hands in, if any. */
  handed: readonly [number, number, number] | undefined;

  /** Whether the next overlay of its chain claims it. */
  retained: boolean;

  /** The stage of its two endpoint angles, ready to be sampled by weight. */
  mix: ReturnType<ReturnType<typeof prepareBlendHumanJoint>>;
}
