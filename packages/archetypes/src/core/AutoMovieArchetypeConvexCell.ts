import type {
  IAutoMovieCompiledModel,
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
  export type ICell = IAutoMovieCompiledModel.ICell;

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
