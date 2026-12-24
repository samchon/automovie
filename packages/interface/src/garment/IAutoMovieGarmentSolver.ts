import type { IAutoMovieArchetypeError } from "../errors/IAutoMovieArchetypeError";
import type { IAutoMovieGeometryError } from "../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieGarmentCut } from "./IAutoMovieGarmentCut";
import type { IAutoMovieGarmentSupport } from "./IAutoMovieGarmentSupport";

/** Physical operations supplied to dressing queries by the compiler. */
export interface IAutoMovieGarmentSolver {
  /**
   * Settle the pieces on their wearer.
   *
   * A garment that does not fit or does not come to rest has its best places beside what is wrong with it. `null` is
   * left for one that is only cut and not sewn.
   */
  wear(
    cut: IAutoMovieGarmentCut,
    support: IAutoMovieGarmentSupport,
    left: IAutoMovieVector3,
    under: readonly IAutoMovieGarmentSolver.IObstacle[],
  ): IAutoMovieResult<IAutoMovieGarmentSolver.IWorn, IAutoMovieArchetypeError, IAutoMovieGarmentSolver.IWorn | null>;

  /** Prepare a stationary wearer and lower layers for a particle pose check. */
  prepareClearance(props: {
    support: Pick<IAutoMovieGarmentSupport, "wearer" | "fabric" | "clearance">;
    under: readonly IAutoMovieGarmentSolver.IObstacle[];
    indices: readonly number[];
    count: number;
  }): IAutoMovieResult<(
    pose: Float64Array,
  ) => readonly IAutoMovieGeometryError[] | null, IAutoMovieGeometryError, null>;

  /**
   * Prepare a surface in one pose for the measurement of how cloths lie on it.
   * Thickness is not taken off.
   *
   * @returns Of a cloth, the least distance in metres, negative as deep as the two cross or
   *   as the cloth lies inside a solid, and where on the cloth that is.
   */
  prepareGap(props: {
    inner: IAutoMovieGarmentSolver.ISurface;
    /** The surface beneath encloses a body, as a skin does. */
    solid: boolean;
  }): (
    cloth: IAutoMovieGarmentSolver.ISurface,
  ) => { distance: number; at: IAutoMovieVector3 };
}

export namespace IAutoMovieGarmentSolver {
  /** A garment on its wearer. */
  export interface IWorn {
    /** `XYZ` metres in the order of the sewn particles. */
    readonly positions: Float64Array;

    /** Largest extension per metre of flat cloth in any direction. */
    readonly extension: number;
  }

  /** Outward triangles over XYZ metres. */
  export interface ISurface {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
  }

  /** A frozen layer below the proposed one, with mid-surface clearance in metres. */
  export interface IObstacle extends ISurface {
    readonly clearance: number;
  }
}
