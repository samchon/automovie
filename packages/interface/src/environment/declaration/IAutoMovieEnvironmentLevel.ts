import type { IAutoMovieEnvironmentOpening } from "./IAutoMovieEnvironmentOpening";
import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";
import type { IAutoMovieEnvironmentRoom } from "./IAutoMovieEnvironmentRoom";
import type { IAutoMovieEnvironmentWall } from "./IAutoMovieEnvironmentWall";

/** One storey. */
export interface IAutoMovieEnvironmentLevel {
  /** Id, unique among the building's storeys. */
  id: string;

  /**
   * Clear height from the floor to the ceiling, metres.
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /**
   * Height of the finished floor above the building's origin, metres. Absent, the
   * lowest storey lies at 0 and every other two slabs above the ceiling below it,
   * which are that ceiling's slab and this floor's, or its own slab above a storey
   * without a ceiling. Explicit elevations allow overlapping height ranges.
   * Only positive penetration between the finished solids of distinct levels
   * is a clash. Face contact and a floor in an empty volume are allowed.
   */
  elevation?: number;

  /**
   * `true` for a storey that has no ceiling, such as a nave, a loft or a court, and
   * is open to the roof or to the sky.
   */
  open?: boolean;

  /** Pieces cut through the floor, over the building's XZ plan. */
  readonly floor?: IAutoMovieEnvironmentLevel.ISlab;

  /** Pieces cut through the ceiling. An open storey has no ceiling. */
  readonly ceiling?: IAutoMovieEnvironmentLevel.ISlab;

  /**
   * The rooms. Their interiors are disjoint, and rooms whose outlines run along
   * each other share the wall there.
   *
   * @minItems 1
   */
  rooms: readonly IAutoMovieEnvironmentRoom[];

  /**
   * Shared wall centre lines by literal name on this level's XZ plan, in metres.
   * Omit for independently drawn outlines. A room can follow either direction.
   */
  readonly edges?: Readonly<Record<string, IAutoMovieEnvironmentLevel.IEdge>>;

  /** Walls that differ from the building's. */
  walls?: readonly IAutoMovieEnvironmentWall[];

  /** Doors, windows and passages. */
  openings?: readonly IAutoMovieEnvironmentOpening[];
}

export namespace IAutoMovieEnvironmentLevel {
  /** The clear floor or ceiling of the room containing each cut. */
  export interface ISlab {
    /** Each polygon uses x and y for building X and Z, in metres. */
    readonly releases?: readonly IRelease[];
  }

  /** A piece through the full vertical thickness of its host slab. */
  export type IRelease = Omit<IAutoMovieEnvironmentWall.IRelease, "thickness">;

  /** A directed segment or the circular arc from the first end through a third point to the other end. */
  export type IEdge = {
    readonly from: IAutoMovieEnvironmentPlanPoint;
    readonly to: IAutoMovieEnvironmentPlanPoint;
  } & (
    | { readonly type: "line"; readonly through?: never }
    | { readonly type: "arc"; readonly through: IAutoMovieEnvironmentPlanPoint }
  );
}
