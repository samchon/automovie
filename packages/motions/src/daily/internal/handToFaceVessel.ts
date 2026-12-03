import type {
  IAutoMovieMotionHumanTouchDrink,
  IAutoMovieMotionHumanTouchEffector,
} from "@automovie/interface";

/*
 * The side of a held vessel's rim a drink is taken from, found by the drink's
 * own admission (`humanTouchDrinkDrinking`): the first side, in
 * the order the held prop lists them (`HumanHeld.sides`, the act's own side
 * first, then alternately either way), at which a lean and a facing let the arm
 * hold the vessel as a person drinks.
 *
 * The side and the facing both turn the hand about the vessel's axis: the
 * facing turns the vessel about the mouth, the side turns which point of the
 * rim meets the mouth, so the hand's turn at the lips is the facing less the
 * side. Choosing the side first by how upright the arm holds the vessel without
 * leaning it (`HumanHeld.steadiest`), and only then searching the lean and the
 * facing, confined the hand's turn to that one side's span of facings: a drink
 * whose forearm needed a turn beyond it was refused at the span's edge (facing
 * 90 degrees off head on, the forearm at its twist's end), though another side
 * holds it. With the side free, the sides carry the hand's turn round the whole
 * rim and the facings need cover only the turn between two neighbouring sides,
 * so each side tries the facings within that turn of head on: the rim meets the
 * lips from before the face, as a drinker brings it, rather than from beside
 * the mouth.
 */
export namespace handToFaceVessel {
  /*
   * The side found and its drink.
   */
  export interface IVessel {
    /*
     * The effector of the admitted side.
     */
    effector: IAutoMovieMotionHumanTouchEffector.IEffector;

    /*
     * The facing, lean, tilt and elbow hint its arm was admitted with.
     */
    drink: IAutoMovieMotionHumanTouchDrink.IDrink;
  }
}
