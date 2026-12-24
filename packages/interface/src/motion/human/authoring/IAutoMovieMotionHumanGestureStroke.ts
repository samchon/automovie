/**
 * The gestures and the face regions a hand touches in them.
 *
 * - `wave`: the open palm faces forward beside the head at eye height and
 *   swings side to side.
 * - `raiseHand`: the open palm forward overhead; `cheer` raises both fists and
 *   pumps them.
 * - `fistPump`: one fist, the knuckles up and the palm in, dropping from the
 *   scene's place and rising back on each pump.
 * - `stopPalm`: the open palm pushed forward at shoulder height.
 * - `point`: the index fingertip on the line from the eye to the target, as
 *   people point (Henriques and Crawford 2002, J Neurophysiol 87:1677).
 * - `palmsUp`: both open palms up ahead of the waist, the offering and
 *   not-knowing gesture; `shrug` adds it under raised shoulders.
 * - `beckon`: the palm up at chest height while the fingers curl and open.
 * - `clap`: both palms meet ahead of the chest on each beat.
 * - `thumbsDown`: a fist ahead of the chest with its thumb straight down.
 * - `rubHands`: the palms together, sliding opposite ways along the fingers.
 * - `palmsTogether`: the palms pressed together ahead of the chest, the fingers
 *   up and forward (a prayer, a wai or gassho greeting).
 * - `touchFace`: the index finger held on a face region; `pushGlasses` slides it
 *   up the nose bridge; `scratchHead` rubs it on the head's side.
 * - `nod`, `shakeHead`, `bow`, `chinLift`, `squareShoulders` and `slump` move
 *   the head, the shoulders and the trunk alone.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export namespace IAutoMovieMotionHumanGestureStroke {
  /** A gesture. */
  export type Kind =
    | "wave"
    | "raiseHand"
    | "cheer"
    | "fistPump"
    | "stopPalm"
    | "point"
    | "palmsUp"
    | "beckon"
    | "clap"
    | "rubHands"
    | "palmsTogether"
    | "thumbsDown"
    | "touchFace"
    | "pushGlasses"
    | "scratchHead"
    | "shrug"
    | "nod"
    | "shakeHead"
    | "bow"
    | "chinLift"
    | "squareShoulders"
    | "slump";

  /**
   * A face region a self-touch reaches: the subset of the body's surface
   * regions on the head that `touchFace` may name.
   */
  export type FaceRegion =
    | "forehead"
    | "noseBridge"
    | "mouth"
    | "chin"
    | "templeLeft"
    | "templeRight"
    | "earLeft"
    | "earRight"
    | "nape";
}
