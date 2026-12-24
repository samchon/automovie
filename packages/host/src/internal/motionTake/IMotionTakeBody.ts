import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** What `automovie motion-take open` states about one body of a staging. */
export interface IMotionTakeBody {
  /** The frame of each link in the world, by its id. Places are metres. */
  readonly links: Readonly<Record<string, IMotionTakeBody.ILink>>;

  /** The value of each coordinate, in the order of the rig. */
  readonly coordinates: readonly IMotionTakeBody.ICoordinate[];

  /** Where each loose part made of points lies, by its id. */
  readonly loose: Readonly<Record<string, IMotionTakeBody.ILoose>>;
}

export namespace IMotionTakeBody {
  /** The frame of a link in the world. */
  export type ILink = IAutoMovieRigidTransform;

  /** A named coordinate with its value. */
  export interface ICoordinate extends Pick<
    IAutoMovieResolvedCoordinate,
    "of" | "axis" | "unit"
  > {
    /** Its value in its unit. */
    readonly value: number;
  }

  /**
   * The box around a loose part, along the axes of the world, in metres. The replay
   * has the points themselves, which may be thousands.
   */
  export interface ILoose {
    /** How many points it has. */
    readonly points: number;
    readonly min: IAutoMovieVector3;
    readonly max: IAutoMovieVector3;
  }
}
