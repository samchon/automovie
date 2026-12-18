import type { IAutoMovieGeometryError } from "../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMoviePlantingDetail } from "./IAutoMoviePlantingDetail";
import type { IAutoMoviePlantingMeshPlan } from "./IAutoMoviePlantingMeshPlan";
import type { IAutoMoviePlantingState } from "./IAutoMoviePlantingState";

/** Builds a grown plant's wood and leaves at one level of detail. */
export namespace IAutoMovieMeshPlanting {
  /** The plant, the level and the leaf. */
  export interface IProps {
    /** The grown plant, only read. Every level reads the same one. */
    plant: IAutoMoviePlantingState;

    /** The level of detail. */
    detail: IAutoMoviePlantingDetail;

    /**
     * The leaf, only read: an indexed mesh with normals and texture coordinates,
     * of unit size, its middle at the origin and its `+y` from base to tip, so
     * the base's `y` is -0.5. Texture `v` runs from 0 at the base to 1 at the
     * tip. Absent, a blade folded along its midrib, its edges raised by one unit
     * of `z` on its upper face.
     */
    leaf?: IAutoMovieMesh;
  }

  /** A level counted, whose two meshes are built apart, each when asked for. */
  export interface IPrepared {
    /** What the meshes draw. */
    plan: IAutoMoviePlantingMeshPlan;

    /** Build the wood, or return the finding at the limb refused. */
    buildWood: () => IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, null>;

    /** Build the leaves. */
    buildLeaves: () => IAutoMovieMesh;
  }

  /** The plan and the two meshes it counted. */
  export interface IResult {
    /** What was drawn. */
    plan: IAutoMoviePlantingMeshPlan;

    /**
     * Every drawn limb. Texture `u` runs a whole number of times around a limb
     * and `v` along it, both close to metres.
     */
    wood: IAutoMovieMesh;

    /** Every kept leaf, one after another in the plan's order. */
    leaves: IAutoMovieMesh;
  }
}
