import type { AutoMovieArchetypeQuadrupedEars } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEars";
import type { IQuadrupedJawProfile } from "./IQuadrupedJawProfile";
import type { IQuadrupedLipProfile } from "./IQuadrupedLipProfile";
import type { IQuadrupedNostrilsProfile } from "./IQuadrupedNostrilsProfile";
import type { IQuadrupedProportionsNose } from "./IQuadrupedProportionsNose";
import type { IQuadrupedProportionsPoll } from "./IQuadrupedProportionsPoll";

/**
 * The head, fractions of the height at the withers, with its optional
 * authored parts.
 */
export interface IQuadrupedProportionsHead {
  /** The poll above the back and ahead of the shoulder joints. */
  poll: Readonly<IQuadrupedProportionsPoll>;

  /** The nose below and ahead of the poll. */
  nose: Readonly<IQuadrupedProportionsNose>;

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
  jaw?: IQuadrupedJawProfile;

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
