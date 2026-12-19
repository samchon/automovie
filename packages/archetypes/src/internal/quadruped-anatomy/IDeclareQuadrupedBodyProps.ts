import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";

/** What decides a four-legged animal's body. */
export interface IDeclareQuadrupedBodyProps {
  /** The species' proportions. */
  body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>;

  /** Height at the withers, metres. */
  withers: number;

  /** Circumference at the heart girth, metres. */
  girth: number;

  /** What it stands on: hooves, or its digits' pads. */
  foot: "hoof" | "paw";

  /** Measured limb joint angles; a dog's when absent. */
  angles?: Readonly<IQuadrupedJointAngles>;

  /**
   * The caller's own parts that move with a bone, such as horns with the head
   * and a collar with the neck. The trunk carries those left out.
   */
  carried?: Readonly<
    Partial<Record<AutoMovieArchetypeQuadrupedBody.Bone, readonly string[]>>
  >;

  /**
   * True when the caller declares its own `leftEar` and `rightEar`, rooted at
   * their local `y` minimum, instead of the plates of `body.head.ears`.
   */
  ears?: true;
}
