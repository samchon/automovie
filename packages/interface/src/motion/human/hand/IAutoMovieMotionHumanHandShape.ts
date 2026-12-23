/**
 * The finger joints of a named hand shape: the angles
 * `IAutoMovieMotionHumanHand.Shape` stands for on every finger and thumb
 * segment of one hand.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export namespace IAutoMovieMotionHumanHandShape {
  /**
   * A hand shape that carries a meaning of its own: the shapes of the emblems
   * the gesture lexicon adds, beside the four working shapes of
   * `IAutoMovieMotionHumanHand.Shape`.
   *
   * - `thumbUp`: the fist with the thumb straight.
   * - `ok`: the forefinger and the thumb bent into a ring, the others open.
   * - `victory`: the forefinger and the middle finger straight and spread, the
   *   others folded.
   * - `crossed`: the forefinger and the middle finger straight and laid toward
   *   each other, the others folded.
   * - `count1` to `count5`: that many digits straight from the forefinger on, the
   *   thumb last (one convention of several; cultures differ).
   * - `snap`: the middle finger's tip on the thumb's, as before a snap.
   * - `quotes`: the forefinger and the middle finger hooked, the others folded.
   * - `claw`: every digit spread and hooked, as a raised paw.
   * - `horns`: the forefinger and the little finger straight, the others folded.
   * - `fingerGun`: the forefinger straight ahead and the thumb up, the others
   *   folded.
   * - `fingerHeart`: the thumb's pad laid across the forefinger's, the others
   *   folded.
   * - `shaka`: the thumb and the little finger straight and spread, the others
   *   folded.
   * - `pinkyExtended`: the little finger straight, the others folded.
   * - `vulcan`: every digit straight, the middle and the ring finger spread apart.
   * - `moneyRub`: the thumb's pad on the pads of the forefinger and the middle
   *   finger, the others folded.
   * - `saluteFlat`: the four fingers straight and closed, the thumb along them.
   * - `chefKiss`: the tips of all five digits brought together.
   *
   * A heart of two hands is a meeting of both hands, not a shape of one.
   */
  export type Emblem =
    | "thumbUp"
    | "ok"
    | "victory"
    | "crossed"
    | "count1"
    | "count2"
    | "count3"
    | "count4"
    | "count5"
    | "snap"
    | "quotes"
    | "claw"
    | "horns"
    | "fingerGun"
    | "fingerHeart"
    | "shaka"
    | "pinkyExtended"
    | "vulcan"
    | "moneyRub"
    | "saluteFlat"
    | "chefKiss";
}
