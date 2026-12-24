import type { AutoMovieHumanoidBone, IAutoMovieJointConstraint } from "@automovie/interface";

/** One joint of a test body, before it is placed into a skeleton. */
export interface ITestJoint {
  /** The body's own word for the joint. */
  readonly name: string;

  /** The joint it hangs on, or null for the root. */
  readonly parent: string | null;

  /** Metres from the parent in the rest pose, where no joint is turned. */
  readonly at: readonly [x: number, y: number, z: number];

  /** What the joint may do, or null for the range its slot has by default. */
  readonly constraint: IAutoMovieJointConstraint | null;

  /** The slot of the present pose engine that carries the joint. */
  readonly slot: AutoMovieHumanoidBone;
}
