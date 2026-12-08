import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { ofConvexCellArchetype } from "../path-clearance/ofConvexCellArchetype";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";
import { addArchetypeBuilderPart } from "./addArchetypeBuilderPart";

/** Place an admitted convex cell and retain its geometry for later reads. */
export function appendArchetypeConvexCell(
  inventory: IArchetypeBuilderParts,
  id: string,
  points: readonly IAutoMovieVector3[] | AutoMovieArchetypeConvexCell.ICell,
  at: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
  options?: AutoMovieArchetypeBuilder.IOptions,
): void {
  const cell: AutoMovieArchetypeConvexCell.ICell =
    "geometry" in points ? points : ofConvexCellArchetype(points);
  addArchetypeBuilderPart(
    inventory,
    id,
    cell.geometry,
    at,
    options?.rotation,
    options,
  );
  inventory.cells.set(id, cell);
}
