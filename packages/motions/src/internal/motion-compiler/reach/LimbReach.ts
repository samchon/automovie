import type {
  AutoMovieHumanoidBone,
  IAutoMoviePose,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/** What a two-joint limb answers to one goal. */
export type LimbReach =
  | LimbReach.IReached
  | LimbReach.IMissed
  | LimbReach.IRefusedJoint
  | LimbReach.IBlocked;

/** The answers of {@link LimbReach}. */
export namespace LimbReach {
  /** The end meets the goal with every joint inside its range. */
  export interface IReached {
    /** Discriminator. */
    readonly type: "reached";

    /** The pose with the limb placed. */
    readonly pose: IAutoMoviePose;

    /** The branch, swivel and twist it was placed at, and the arcs holding them. */
    readonly seed: IAutoMovieSwivelSeed;

    /** The swivel's turn from the pole, degrees. */
    readonly turn: number;

    /** Metres between the placed end joint and the target. */
    readonly distance: number;

    /** Degrees between the placed and the asked end rotation; 0 without one. */
    readonly rotation: number;
  }

  /** The target lies outside the limb's reach. */
  export interface IMissed {
    /** Discriminator. */
    readonly type: "reach";

    /** Metres between the target and the nearest point the limb reaches. */
    readonly missing: number;
  }

  /** The limb reaches the target only with a joint outside its range. */
  export interface IRefusedJoint {
    /** Discriminator. */
    readonly type: "range";

    /** The joint without an admissible angle. */
    readonly bone: AutoMovieHumanoidBone;
  }

  /** The admitted placements pass through what the limb keeps clear of. */
  export interface IBlocked {
    /** Discriminator. */
    readonly type: "clearance";
  }
}
