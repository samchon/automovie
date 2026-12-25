import type { IAutoMovieArchetypeError } from "../errors/IAutoMovieArchetypeError";
import type { IAutoMovieGeometryError } from "../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieGarmentCut } from "./IAutoMovieGarmentCut";
import type { IAutoMovieGarmentSupport } from "./IAutoMovieGarmentSupport";

/** Physical operations supplied to dressing queries by the compiler. */
export interface IAutoMovieGarmentSolver {
  /**
   * Settle the pieces on their wearer.
   *
   * A garment that does not fit has its best places beside what is wrong with it. `null` is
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

  /**
   * Prepare the neutral skin that carries sewn garments into its poses.
   *
   * @param skin Copies of a vertex along a seam count as one only where the indices name the
   *   same row.
   */
  prepareCarrying(
    skin: IAutoMovieGarmentSolver.ISurface,
  ): IAutoMovieResult<IAutoMovieGarmentSolver.ICarrier, IAutoMovieGeometryError, null>;
}

export namespace IAutoMovieGarmentSolver {
  /** A garment on its wearer. */
  export interface IWorn {
    /** `XYZ` metres in the order of the sewn particles. */
    readonly positions: Float64Array;

    /** Largest extension per metre of flat cloth in any direction. */
    readonly extension: number;
  }

  /** A skin with the garments that it carries. */
  export interface ICarrier {
    /**
     * Read the skin in a pose, which counts for every garment until the next one. The neutral
     * skin counts before the first.
     */
    readonly pose: (positions: ArrayLike<number>) => void;

    /**
     * Bind a garment as it is worn on the neutral skin.
     *
     * @returns Reads the garment in the last pose of the skin, or on the neutral skin where none
     *   was read yet, over the garments beneath it in the
     *   order of `under`. It keeps its place on the skin, gives until its edges have their
     *   length again, and lies clear of what is beneath. It depends on no earlier pose.
     */
    readonly bind: (
      cloth: IAutoMovieGarmentSolver.ICarried,
    ) => IAutoMovieResult<
      (under: readonly ArrayLike<number>[]) => Float64Array,
      IAutoMovieGeometryError,
      null
    >;
  }

  /** A sewn garment on the neutral skin, by its particles. */
  export interface ICarried extends ISurface {
    /** Place in metres of each corner of each face on its flat pattern, in the order of `indices`. */
    readonly flat: readonly IAutoMovieVector2[];

    /** Greatest admitted extension of the fabric over the flat pattern. */
    readonly stretch: number;

    /** Particles of the openings that are held on the wearer, as a waistband is. */
    readonly held: readonly number[];

    /** Pairs of particles that a button or a stitch holds together. */
    readonly ties: readonly (readonly [number, number])[];

    /** Distance in metres that it keeps from the skin. */
    readonly clearance: number;

    /** The garments beneath it as they are worn on the neutral skin. */
    readonly under: readonly IObstacle[];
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
