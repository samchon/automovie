import type { AutoMovieArchetypeQuadrupedEars } from "../../../animals/AutoMovieArchetypeQuadrupedEars";
import type { IProfile } from "../QuadrupedJaw";
import type { IProfile as IQuadrupedLipProfile } from "../QuadrupedLip";
import type { IProfile as IQuadrupedNostrilsProfile } from "../QuadrupedNostrils";

import type { IPoll } from "./IPoll";
import type { INose } from "./INose";

/**
 * The head, fractions of the height at the withers, with its optional
 * authored parts.
 */
export interface IHead {
  /** The poll above the back and ahead of the shoulder joints. */
  poll: Readonly<IPoll>;

  /** The nose below and ahead of the poll. */
  nose: Readonly<INose>;

  /** The head bar's radius. */
  radius: number;

  /** The mouth's corners above and behind the nose. */
  mouth: number;

  /**
   * Optional explicit reference pinnae and authored coarse plate
   * construction.
   */
  ears?: AutoMovieArchetypeQuadrupedEars.IProfile;

  /** Optional authored coarse jaw inside the head capsule (`QuadrupedJaw`). */
  jaw?: IProfile;

  /**
   * Optional authored coarse upper lip inside the head capsule
   * (`QuadrupedLip`).
   */
  lip?: IQuadrupedLipProfile;

  /**
   * Optional authored coarse nostrils inside the head capsule
   * (`QuadrupedNostrils`).
   */
  nostrils?: IQuadrupedNostrilsProfile;
}
