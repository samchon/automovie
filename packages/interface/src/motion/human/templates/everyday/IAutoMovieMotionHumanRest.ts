/**
 * Standing with the hands at rest places: in the front pockets, on the hips,
 * arms crossed, clasped in front or behind, behind the head, the chin on a
 * fist, or a palm under the other elbow, each hand moved there and held.
 *
 * Every rest place is an effector goal on the performer's own body, so the
 * place rides the body: breathing and sway carry the hands with it, and a laid
 * hand touches the skin rather than sinking into it. The places:
 *
 * - `side`: no goal; the arm hangs relaxed as the body under the rest holds it.
 * - `pocket`: the palm on the front pocket region of the same side's thigh,
 *   fingers down, as a hand slipped into a front pocket shows from outside.
 * - `hip`: the palm on the hip region, the side of the pelvis facing out and
 *   up over the iliac crest, fingers forward and turned down from the crest,
 *   thumb back round the waist, elbow out (akimbo). Each hand's turn is the
 *   performer's own draw (`rest.hip.drop`), so people and hands differ.
 * - `crossed`: arms folded, the right forearm over and in front of the left.
 *   Each palm lies on the front of the other upper arm, fingers round its
 *   outside: the right palm down at the left elbow and the left palm as far up
 *   the right upper arm from three quarters of the way to its elbow, as the
 *   rest law moved them apart before its migration (17f76734a^), and the right
 *   arm hangs farther forward, so the forearms cross in front of the lower
 *   chest, the right resting on the left.
 * - `claspedFront`: the hands folded before the body, the right palm on the
 *   back of the left hand.
 * - `claspedBehind`: parade rest; the back of the left hand on the lower back,
 *   palm facing back, and the back of the right hand in the left palm.
 * - `behindHead`: each palm on the back of the head beside the midline, elbows
 *   wide.
 * - `chinRest`: the top of the fist under the chin, the elbow low and forward;
 *   with both hands, the chin on both fists, stacked.
 * - `elbowSupport`: the palm under the other arm's elbow while that hand is at
 *   `chinRest`, the thinking pose.
 *
 * The moving hands travel together over one free-space movement timed by the
 * farther hand's travel, so they arrive together, and then hold. A hand at
 * `side` is not moved.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanRest {
  /**
   * Parameters: each hand at a place of its own, both hands at one place they
   * hold together, or a chin on a fist whose elbow the other palm supports.
   */
  export type IParams =
    | ISeparate
    | IPaired<"crossed">
    | IPaired<"claspedFront">
    | IPaired<"claspedBehind">
    | IPaired<"behindHead">
    | ILeftSupport
    | IRightSupport;

  /** What every rest states. */
  export interface IHold {
    /**
     * How long the hands stay at their places once they arrive, seconds,
     * positive; 2 when absent. Crossed hands close round the arms within it.
     *
     * @exclusiveMinimum 0
     */
    hold?: number;
  }

  /** Each hand at a place it holds alone. */
  export interface ISeparate extends IHold {
    /** The left hand's place; `side` when absent. */
    left?: SinglePlace;

    /** The right hand's place; `side` when absent. */
    right?: SinglePlace;
  }

  /**
   * A place that holds both hands, named for both.
   *
   * @template At The place.
   */
  export interface IPaired<At extends PairedPlace> extends IHold {
    /** The left hand's place. */
    left: At;

    /** The right hand's place. */
    right: At;
  }

  /** The chin on the right fist, its elbow on the left palm. */
  export interface ILeftSupport extends IHold {
    /** The left palm is under the right elbow. */
    left: "elbowSupport";

    /** The right fist is under the chin. */
    right: "chinRest";
  }

  /** The chin on the left fist, its elbow on the right palm. */
  export interface IRightSupport extends IHold {
    /** The left fist is under the chin. */
    left: "chinRest";

    /** The right palm is under the left elbow. */
    right: "elbowSupport";
  }

  /** A place one hand holds alone. */
  export type SinglePlace = "side" | "pocket" | "hip" | "chinRest";

  /** A place both hands hold together. */
  export type PairedPlace =
    | "crossed"
    | "claspedFront"
    | "claspedBehind"
    | "behindHead";

  /** A rest place. */
  export type Place = SinglePlace | PairedPlace | "elbowSupport";
}
