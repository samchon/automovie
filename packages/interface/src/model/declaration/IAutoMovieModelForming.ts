import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelShape } from "./IAutoMovieModelShape";

/**
 * A part that a coordinate carries from one stated shape to another: a sack that sags as it
 * is lifted, a broom that splays, a roll that gets thinner, a cushion that gives.
 *
 * Between two rows each point of the surface goes straight, and beyond the outer ones the
 * part keeps their shape. Only the drawing changes. The mass and the solids stay those of
 * the part's own shape, and so does a site that no row places.
 *
 * The rig gets a channel `<id>#<row>` for each row with a shape. It follows the coordinate
 * and moves the morph target of the same name, as a blend shape is driven by a key.
 *
 * Follows the relative shape keys of Blender 4.2, `source/blender/blenkernel/intern/key.cc`,
 * driven by one value.
 */
export interface IAutoMovieModelForming {
  /** Id among the formings. Nothing else of the model has it. */
  id: string;

  /** The part whose shape changes. */
  part: string;

  /** A joint, a share or a channel of the model that says how far. */
  by: IAutoMovieRigCoordinate;

  /**
   * The shapes by the value of the coordinate. Exactly one row states no `shape` and stands
   * for the part's own.
   *
   * @minItems 2
   */
  rows: readonly IAutoMovieModelForming.IRow[];
}
export namespace IAutoMovieModelForming {
  /** The part at one value. */
  export interface IRow {
    /** Value of the coordinate, strictly rising from row to row. */
    at: number;

    /**
     * The shape, of the part's own type and with the same number of points, sections and
     * sides, in the part's own axes. Absent, the part's own shape.
     */
    shape?: IAutoMovieModelShape;

    /**
     * Where sites of the model lie at this value. They go straight from row to row and keep
     * their direction. A row that leaves a site out has it at its place of rest.
     */
    sites?: readonly IAutoMovieModelForming.ISite[];
  }

  /** A site that goes along. */
  export interface ISite {
    /** Id of the site. */
    site: string;

    /** Its place, read with every part at rest. Its direction is ignored. */
    at: IAutoMovieModelAnchor;
  }
}
