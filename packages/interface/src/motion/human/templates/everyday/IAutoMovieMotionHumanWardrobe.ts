import type { IAutoMovieMotionHumanWardrobeFoot } from "./IAutoMovieMotionHumanWardrobeFoot";
import type { IAutoMovieMotionHumanWardrobeJacket } from "./IAutoMovieMotionHumanWardrobeJacket";
import type { IAutoMovieMotionHumanWardrobeSide } from "./IAutoMovieMotionHumanWardrobeSide";

/**
 * Dressing oneself with a staged garment (`wardrobe`): carry a held open-front
 * jacket on, thread or clear one sleeve, move its zip, or put footwear on or
 * take it off one raised foot while seated.
 */
export type IAutoMovieMotionHumanWardrobe =
  | IAutoMovieMotionHumanWardrobeJacket
  | IAutoMovieMotionHumanWardrobeSide
  | IAutoMovieMotionHumanWardrobeFoot;

/** The sided and footwear modes of dressing. */
export namespace IAutoMovieMotionHumanWardrobe {
  /** The modes that thread or clear one sleeve or move the zip with one hand. */
  export type Sided = "sleeveIn" | "sleeveOut" | "closeZip" | "openZip";

  /** The seated modes that put footwear on or take it off one foot. */
  export type Footwear = "footwearOn" | "footwearOff";
}
