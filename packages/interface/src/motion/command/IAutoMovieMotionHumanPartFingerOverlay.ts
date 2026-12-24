import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanEnvelope } from "../human/authoring/IAutoMovieMotionHumanEnvelope";
import type { AutoMovieMotionHumanFingerJoint } from "../human/hand/AutoMovieMotionHumanFingerJoint";

/**
 * Lay a finger shape over one hand, whatever the body does.
 *
 * It turns the named finger joints of that hand and nothing else: the wrist,
 * the arm and the other hand keep their motion. It is refused while the hand
 * holds, grips or presses anything, naming the hold.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFingerOverlay<
  Instant extends string = string,
> {
  /** Operation requested on the enclosing action clock. */
  readonly type: "fingerOverlay";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: IAutoMovieMotionHumanEnvelope<Instant> & {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /**
     * The shape: clinical degrees `[flexion, abduction, twist]` by joint. A
     * joint left out keeps the angle its actions give it.
     */
    readonly joints: Readonly<
      Partial<
        Record<
          AutoMovieMotionHumanFingerJoint,
          readonly [flexion: number, abduction: number, twist: number]
        >
      >
    >;

    /**
     * How far the hand goes from its actions' shape to this one while it
     * holds: 1 is this shape.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly weight: number;
  };
}
