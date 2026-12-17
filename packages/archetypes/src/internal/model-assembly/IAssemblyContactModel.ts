import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";

/** The minimum assembly state needed for a physical inspection. */
export interface IAssemblyContactModel {
  readonly archetype: string;
  readonly parts: readonly IAutoMovieModelPart[];
  readonly convexCells: AutoMovieArchetypeConvexCell.Table;
}
