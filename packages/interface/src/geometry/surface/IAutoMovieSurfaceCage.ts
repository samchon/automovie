import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieSubdivisionCage } from "../mesh/IAutoMovieSubdivisionCage";
import type { IAutoMovieSubdivisionCrease } from "../mesh/IAutoMovieSubdivisionCrease";
import type { IAutoMovieSurfaceCoordinate } from "./IAutoMovieSurfaceCoordinate";

/**
 * A surface network sampled at one tier: a quad control cage ready for
 * `subdivideSurface`, with the surface coordinate of every face corner, the
 * per-patch grids and the named rings.
 *
 * Within a tier the cage's connectivity, UV layout and coordinates depend only
 * on the network's patch and count declarations, never on the shapes of its
 * sweeps and curves, so every input of one network yields the same topology and
 * only positions change. Every tier addresses the same coordinates, `(patch, s,
 * t)`, so a point bound on one tier is found on another by `mapSurfaceTier`.
 */
export interface IAutoMovieSurfaceCage {
  /** The tier sampled. */
  tier: string;

  /**
   * Cage segments along each segment that the tier states, when the network was
   * sampled to a stated deviation. Omitted, one.
   *
   * @type uint32
   * @minimum 1
   */
  divisions?: number;

  /** Control cage in metres, quads only, with face-varying UVs. */
  cage: IAutoMovieSurfaceCage.ICage;

  /**
   * Packed pre-inverse generating samples `[x, y, z, ...]`, metres, after girth
   * adjustment and control pins: cell-averaged sweep samples, curve samples and
   * blend controls. Only limitTargetMask rows are hard limit equalities; pinned
   * entries are declared control positions, not geometric curve points, and
   * held blend interiors retain their generating controls.
   */
  targets: number[];

  /** Whether each vertex is a pinned ring vertex, kept at its given position. */
  pinned: boolean[];

  /**
   * Active limit equalities: false for control pins, blend controls and a
   * sample made without fitting.
   */
  limitTargetMask: boolean[];

  /** Surface coordinate of each face corner, aligned with `cage.faces`. */
  corners: Array<
    [
      IAutoMovieSurfaceCoordinate,
      IAutoMovieSurfaceCoordinate,
      IAutoMovieSurfaceCoordinate,
      IAutoMovieSurfaceCoordinate,
    ]
  >;

  /** Each patch's grid, in the network's patch order. */
  patches: IAutoMovieSurfaceCage.IPatch[];

  /** Vertex indices of each named ring in loop order. */
  rings: Record<string, number[]>;

  /**
   * Optional semantic loop vertex indices, keyed by each ring's semantic tag.
   */
  semanticLoops?: Record<string, number[]>;

  /**
   * Optional cage face indices by semantic patch tag.
   */
  patchTags?: Record<string, number[]>;

  /** Collected subdivision creases on cage edges. */
  creases?: readonly IAutoMovieSubdivisionCrease[];

  /**
   * Largest distance between a fitted vertex's limit point and its target,
   * metres.
   */
  residual: number;

  /**
   * What the cage at rest misses: a fit, a girth or the stated deviation. The cage
   * is the nearest one. Absent when nothing is missed.
   */
  findings?: readonly IAutoMovieGeometryError[];
}

/** Data and callback contracts shared by the SurfaceCage operations. */
export namespace IAutoMovieSurfaceCage {
  /** One patch's grid at the tier. */
  export interface IPatch {
    /** The patch's name. */
    name: string;

    /** Faces along `s`; for a transition band, the finer ring's count. */
    columns: number;

    /** Faces along `t`, a transition band's rows included. */
    rows: number;

    /**
     * Whether the faces form the grid below; a transition band's do not, and
     * each face's corners carry its coordinates.
     */
    grid: boolean;

    /**
     * Face indices; on a grid, row by row from `t` 0, each row from `s` 0, so
     * face `(i, j)` is `faces[j * columns + i]`.
     */
    faces: number[];
  }

  /** Quad faces and packed generating control positions. */
  export interface ICageControls {
    /** Packed control positions `[x, y, z, ...]`, metres. */
    positions: number[];

    /** Quads as four vertex indices, counterclockwise seen from outside. */
    faces: number[][];
  }

  /** Quad control cage with face-varying UV value and corner arrays. */
  export type ICage = Required<
    Pick<IAutoMovieSubdivisionCage, "uvs" | "uvFaces">
  > &
    ICageControls;
}
