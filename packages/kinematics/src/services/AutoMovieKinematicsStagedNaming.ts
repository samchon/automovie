import type {
  IAutoMovieFilmView,
  IAutoMovieResolvedCoordinate,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nameStagedBodies } from "../internal/staged-motion/nameStagedBodies";

/** Read a staged sample by the names that the rigs of its bodies give. */
export namespace AutoMovieKinematicsStagedNaming {
  /** One body of a staging at the sampled second. */
  export interface IBody {
    /** The frame of each link in the world, by its id. Places are metres. */
    readonly links: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /** The value of each coordinate, in the order of the rig. */
    readonly coordinates: readonly ICoordinate[];

    /** Where each loose part made of points lies, by its id. */
    readonly loose: Readonly<Record<string, ILoose>>;
  }

  /** A named coordinate with its value. */
  export interface ICoordinate extends Pick<
    IAutoMovieResolvedCoordinate,
    "of" | "axis" | "unit"
  > {
    /** Its value in its unit. */
    readonly value: number;
  }

  /**
   * The box around a loose part, along the axes of the world, in metres. The sample has
   * the points themselves, which may be thousands.
   */
  export interface ILoose {
    /** How many points it has. The box of none is at the origin. */
    readonly points: number;
    readonly min: IAutoMovieVector3;
    readonly max: IAutoMovieVector3;
  }

  /**
   * State every body of a staged motion by the names of its rig.
   *
   * Loose joints are not listed among the loose parts, because their state is that of
   * their coordinates.
   *
   * @param staged The motion with its sample. The bodies of both have one order.
   * @returns Each body by its id, or `null` where it does not exist at the second.
   */
  export function bodies(
    staged: IAutoMovieFilmView.IStaged,
  ): Readonly<Record<string, IBody | null>> {
    return nameStagedBodies(staged);
  }
}
