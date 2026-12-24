import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";

/** What decides a four-legged animal's body. */
export interface IDeclareQuadrupedBodyProps {
  /** The species' proportions. */
  body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>;

  /** Height at the withers, metres. */
  withers: number;

  /** The barrel's half width and half depth, metres, which its girth decides. */
  section: Readonly<Record<"across" | "along", IAutoMovieModelDeclaration.IBind<number, string>>>;

  /** Radius at the muzzle, in metres. */
  muzzleRadius: IAutoMovieModelDeclaration.IBind<number, string>;

  /** What it stands on: hooves, or its digits' pads. */
  foot: "hoof" | "paw";

  /** Measured limb joint angles. */
  angles: Readonly<IQuadrupedJointAngles>;

  /** The author's own joint ranges, over the species'. */
  ranges?: AutoMovieArchetypeQuadrupedBody.IRanges;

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
