import type { IAutoMovieWorldBounds } from "@automovie/interface";
import type {
  AutoMoviePhysicsBallSweep,
  AutoMoviePhysicsClearance,
} from "@automovie/physics";

/**
 * The solids and loose parts of all bodies of a motion, and all that stands still around
 * them, beside the balls of a camera, prepared once for every question of their distance.
 *
 * All links stand in one list. Each ball of the camera is
 * larger by the slack, so what touches none of them stays outside the true ball.
 */
export interface ICameraLinks {
  /** The ball that keeps the camera's own radius free. */
  readonly camera: IBall;

  /** The ball that stands for a line of sight, as thick as the slack alone. */
  readonly sight: IBall;

  /** Metres by which a ball is too large, and the shortest step of a sweep. */
  readonly slack: number;

  /** Metres that the camera keeps free around itself, without the slack. */
  readonly radius: number;

  /** Number of the first link of each body. Its further links follow in order. */
  readonly first: readonly number[];

  /** Every link with a solid, by its number in the list. */
  readonly solids: readonly {
    readonly link: number;

    /** What a finding calls it: `body/link`, or the id of a thing that stands still. */
    readonly id: string;

    /** Number of the body that moves it, or the world bounds of a static obstacle. */
    readonly of: number | IAutoMovieWorldBounds;

    /** Whether the link is one solid that is convex, so not a mesh or a terrain. */
    readonly convex: boolean;

    /** Optional timed replacement takeover instant for a static obstacle (#9052). */
    readonly replacedBy?: {
      readonly body: number;
      readonly from: number;
    };
  }[];

  /** Every loose part that has points. Where these are is read from each sample. */
  readonly loose: readonly (AutoMoviePhysicsBallSweep.ILooseCells & {
    /** What a finding calls it: `body/part`. */
    readonly id: string;

    /** Number of the body that has it. */
    readonly of: number;

    /** Number of the part in the rig. */
    readonly part: number;
  })[];

  /** How many links stand in the list. */
  readonly count: number;

  /** Reads the asked pairs of a ball and a solid. */
  readonly distances: AutoMoviePhysicsClearance.Reader;
}

/** One ball of the camera. */
interface IBall {
  /** Its number in the list of links. */
  readonly link: number;

  /** The pair of it with the first solid. The pairs with the further solids follow in order. */
  readonly pair: number;
}
