import type {
  IAutoMovieMeshGeometry,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ofConvexCellArchetype } from "../internal/path-clearance/ofConvexCellArchetype";

/**
 * An explicitly authored convex volume shared by appearance, mass and contact.
 * A shell consists of separate wall cells; the empty interior is never hulled.
 */
export namespace AutoMovieArchetypeConvexCell {
  /** Local cells by their visible model part ids. */
  export type Table = ReadonlyMap<string, ICell>;

  /** An admitted local cell, owned immutably with its model after construction. */
  export interface ICell {
    /** Owned local corners in metres; consumers do not mutate them. */
    readonly points: readonly IAutoMovieVector3[];
    /** Visible closed boundary; its identity binds this record to its part. */
    readonly geometry: IAutoMovieMeshGeometry;
    /** Admitted convex hull faces shared by mass and collider consumers. */
    readonly hull?: IAutoMoviePhysicalHullFaces.IHull;
    /** Uniform local volume in cubic metres. */
    readonly volume: number;
    /** Centroid in cell-local metres. */
    readonly centroid: IAutoMovieVector3;
    /** Principal central moments per unit mass in square metres. */
    readonly unit: IAutoMovieVector3;
    /** Unit rotation from principal axes to the local point frame. */
    readonly inertiaRotation: IAutoMovieQuaternion;
  }

  /**
   * Admit one real convex cell and derive all its consumers' local data once.
   *
   * @param input Local corners in metres, spanning positive volume.
   * @returns Independently owned points, visible mesh and local mass data.
   * @throws {Error} For insufficient points, zero volume or unrepresentable
   *   local mass data.
   */
  export function of(input: readonly IAutoMovieVector3[]): ICell {
    return ofConvexCellArchetype(input);
  }
}
