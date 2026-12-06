import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { IMassLocal } from "./IMassLocal";
import { primitiveMassArchetype } from "./primitiveMassArchetype";

/**
 * Read primitive or explicitly declared convex-cell local mass data.
 *
 * @param part Current local part with unit scale.
 * @param cells Producer-owned cell records, keyed by their part ids.
 * @returns Local SI solid data, or null for a plane or unsupported geometry.
 * @throws {Error} For invalid primitives or changed geometry under a declared
 *   cell id.
 */
export function localMassArchetype(
  part: IAutoMovieModelPart,
  cells: AutoMovieArchetypeConvexCell.Table,
): IMassLocal | null {
  const cell: AutoMovieArchetypeConvexCell.ICell | undefined = cells.get(
    part.id,
  );
  if (cell !== undefined) {
    if (part.geometry !== cell.geometry)
      throw new Error(
        `Convex cell ${part.id} no longer matches its visible geometry`,
      );
    return cell;
  }
  return part.geometry.type === "primitive"
    ? primitiveMassArchetype(part.geometry.shape)
    : null;
}
