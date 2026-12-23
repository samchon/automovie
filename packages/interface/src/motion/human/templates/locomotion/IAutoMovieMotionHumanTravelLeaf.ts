/**
 * Opening a door by its handle and holding it while the leaf swings: the hand
 * reaches the handle, closes on it and goes with it, the person standing while
 * the arm alone keeps the handle and walking round with the leaf when it would
 * not.
 *
 * The leaf's swing is the scene's: the door is a prop whose handle moves within
 * it (`IAutoMovieMotionHumanProp.point`, as an articulated door gives its
 * handle), and the hand follows the handle at every second through
 * `AutoMovieMotionHumanGrip.on`, one planned arm clear of the body. The reach
 * is an aimed movement onto the handle, timed at the performer's skill by its
 * distance and the handle's width; a handle below the standing reach, such as a
 * car door's, is taken leaning toward it, the shoulder carried forward over the
 * handle (the reach's lean recourse). While the arm's own fit keeps the hand on
 * the handle from the standing feet, the person stands. Once the leaf turns
 * farther than that, the body keeps the place relative to the leaf it took the
 * handle from, walking backward and round with it, facing it, at the handle's
 * pace and never faster than the walk's fastest cadence. A leaf swung faster
 * than that walk follows is refused on `handle` (`reach`) with the largest
 * swing followed; a swing the arm still cannot keep the handle through is
 * refused by the grip.
 *
 * @example
 *   chain.act("openDoor", {
 *     door: "frontDoor",
 *     handle: "pull",
 *     duration: 2.5,
 *   });
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanTravelLeaf {
  /** Parameters of opening a door. */
  export interface IParams {
    /** The door: its prop's subject id in the performance. */
    door: string;

    /**
     * The handle taken: one of the prop's points, such as a door's `pull` or
     * `push`.
     */
    handle: string;

    /**
     * Seconds from the start of the reach to the end of the hold; longer than
     * the reach itself, or the opening is refused on `duration`.
     */
    duration: number;

    /** The hand; the right when absent. */
    hand?: "left" | "right";
  }
}
