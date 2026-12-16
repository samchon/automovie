import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import type { ITableDraw } from "./ITableDraw";
import { TABLE_AFFORDANCES } from "./TABLE_AFFORDANCES";
import { TABLE_NAMES } from "./TABLE_NAMES";
import { emitTableSolids } from "./emitTableSolids";
import type { ITableTopFace } from "./ITableTopFace";
import { tableAffordance } from "./tableAffordance";

/** Publish all solids and contacts of an admitted table in declaration order. */
export function buildTableArchetype(
  table: ITableDraw,
  top: ITableTopFace,
  id: string | undefined,
): AutoMovieArchetype<AutoMovieArchetypeTable.Affordance, AutoMovieArchetypeTable.Dimension> {
  const { kind, draw } = table;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeTable.Affordance,
    AutoMovieArchetypeTable.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "wood",
    id,
    name: TABLE_NAMES[kind],
    draw,
  });
  emitTableSolids(top, builder);
  for (const site of TABLE_AFFORDANCES)
    builder.affordance(tableAffordance(top, site));
  return builder.build(table.mass);
}
