import type { AutoMovieArchetypeQuadrupedEars } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEars";
import type { IQuadrupedJawProfile } from "./IQuadrupedJawProfile";
import type { IQuadrupedLipProfile } from "./IQuadrupedLipProfile";
import type { IQuadrupedNostrilsProfile } from "./IQuadrupedNostrilsProfile";
import type { IQuadrupedProportionsNose } from "./IQuadrupedProportionsNose";
import type { IQuadrupedProportionsPoll } from "./IQuadrupedProportionsPoll";
import type { IQuadrupedProportionsRay } from "./IQuadrupedProportionsRay";
import type { QuadrupedProportion } from "./QuadrupedProportion";

/**
 * The head, fractions of the height at the withers, with its optional
 * estimated parts.
 */
export interface IQuadrupedProportionsHead {
  /**
   * The poll above the back and ahead of the shoulder joints, or the neck's own
   * length and pitch from its root.
   */
  poll: Readonly<IQuadrupedProportionsPoll> | Readonly<IQuadrupedProportionsRay>;

  /**
   * The nose below and ahead of the poll, or the head bar's own length and
   * pitch from the poll.
   */
  nose: Readonly<IQuadrupedProportionsNose> | Readonly<IQuadrupedProportionsRay>;

  /** The head bar's radius. */
  radius: QuadrupedProportion;

  /** The mouth's corners above and behind the nose. */
  mouth: number;

  /**
   * Optional explicit reference pinnae and estimated coarse plate
   * construction.
   */
  ears?: AutoMovieArchetypeQuadrupedEars.IProfile;

  /** Optional estimated coarse jaw inside the head capsule (`QuadrupedJaw`). */
  jaw?: IQuadrupedJawProfile;

  /**
   * Optional estimated coarse upper lip inside the head capsule
   * (`QuadrupedLip`).
   */
  lip?: IQuadrupedLipProfile;

  /**
   * Optional estimated coarse nostrils inside the head capsule
   * (`QuadrupedNostrils`).
   */
  nostrils?: IQuadrupedNostrilsProfile;
}
