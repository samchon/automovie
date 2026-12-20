import type { IAutoMovieArchetypeError } from "../errors/IAutoMovieArchetypeError";
import type { IAutoMovieGeometryError } from "../errors/IAutoMovieGeometryError";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieGarmentCut } from "./IAutoMovieGarmentCut";
import type { IAutoMovieGarmentSupport } from "./IAutoMovieGarmentSupport";

/** Physical operations supplied to dressing queries by the compiler. */
export interface IAutoMovieGarmentSolver {
  /** Settle the pieces and return XYZ metres in sewn particle order. */
  wear(
    cut: IAutoMovieGarmentCut,
    support: IAutoMovieGarmentSupport,
    left: IAutoMovieVector3,
    under: readonly IAutoMovieGarmentSolver.IObstacle[],
  ): IAutoMovieResult<{ positions: Float64Array; extension: number }, IAutoMovieArchetypeError, null>;

  /** Prepare a stationary wearer and lower layers for a particle pose check. */
  prepareClearance(props: {
    support: Pick<IAutoMovieGarmentSupport, "wearer" | "fabric" | "clearance">;
    under: readonly IAutoMovieGarmentSolver.IObstacle[];
    indices: readonly number[];
    count: number;
  }): IAutoMovieResult<(pose: Float64Array) => readonly IAutoMovieGeometryError[] | null, IAutoMovieGeometryError, null>;
}

export namespace IAutoMovieGarmentSolver {
  /** A frozen layer below the proposed one, with mid-surface clearance in metres. */
  export interface IObstacle {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly clearance: number;
  }
}
