import type { AutoMovieBodySide } from "../../skeleton";
import type { IAutoMovieHumanParts } from "./IAutoMovieHumanParts";

/**
 * Shape intent on a neutral person. The standing frame has left, up and
 * forward axes. Lengths are in millimetres. Stature stays fixed. Observations
 * remain in the author record even when the construction uses a new length.
 *
 * Compose public value sets by spreading their rows into base. Targets take
 * precedence over base. Within either list a side takes precedence over a
 * bilateral value and the last row for the same site wins. Pins keep their
 * neutral value, including any survey estimate where no observation exists.
 */
export interface IAutoMovieHumanDesign {
  /** Ordered defaults, such as the rows from two sketches. */
  readonly base?: readonly IAutoMovieHumanDesign.ITarget[];
  /** Explicit changes to the sketch. */
  readonly targets?: readonly IAutoMovieHumanDesign.ITarget[];
  /** Lengths to keep when another part changes size. */
  readonly pins?: readonly IAutoMovieHumanDesign.ISite[];
  /** Revisioned part profiles applied to the achieved dimensions. */
  readonly parts?: IAutoMovieHumanParts;
}

export namespace IAutoMovieHumanDesign {
  /**
   * Head height is vertex to menton along the up axis. Face height and
   * width, nose projection and jaw width use the head observation protocols.
   * Eye opening is the vertical palpebral fissure height at the pupil.
   * Shoulder and pelvis breadth are the biacromial and bicristal breadths.
   * Trunk length is the standing rise from the mean crotch to cervicale.
   * Limb lengths follow the extremity observations. Inseam ends at the
   * outer ankle and midpatella height starts at the floor.
   */
  export type Name =
    | "headHeight" | "faceHeight" | "faceWidth" | "eyeOpening"
    | "noseProjection" | "jawWidth" | "shoulderBreadth" | "pelvisBreadth"
    | "trunkLength" | "upperArmLength" | "forearmLength" | "inseam"
    | "midpatellaHeight" | "handLength" | "handBreadth" | "footLength" | "footBreadth";

  export interface ISite {
    readonly name: Name;
    /** Omit for both sides of an eye or a limb and for an unpaired site. */
    readonly side?: AutoMovieBodySide;
  }

  /**
   * Fix a length or multiply the reference by a dimensionless ratio.
   * "neutral" refers to this site's original length. A named reference
   * uses its achieved length on the same side. An unpaired target uses
   * the mean of a paired reference. Cycles keep the neutral lengths.
   */
  export type ITarget = ISite & (
    | {
        /** @exclusiveMinimum 0 */
        readonly mm: number;
      }
    | {
        readonly reference: "neutral" | "stature" | Name;
        /** @exclusiveMinimum 0 */
        readonly ratio: number;
      }
  );
}
