import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import type { IArchetypeBuilderParts } from "../model-assembly/IArchetypeBuilderParts";
import { addArchetypeBuilderPart } from "../model-assembly/addArchetypeBuilderPart";
import { buildArchetypeModel } from "../model-assembly/buildArchetypeModel";
import { createArchetypeBuilderParts } from "../model-assembly/createArchetypeBuilderParts";
import type { ITableDraw } from "./ITableDraw";
import type { ITableTopFace } from "./ITableTopFace";
import { TABLE_AFFORDANCES } from "./TABLE_AFFORDANCES";
import { TABLE_NAMES } from "./TABLE_NAMES";
import { emitTableSolids } from "./emitTableSolids";
import type { readTableMass } from "./readTableMass";
import { tableAffordance } from "./tableAffordance";

/** Publish all solids and contacts of an admitted table in declaration order. */
export function buildTableArchetype(
  table: ITableDraw,
  top: ITableTopFace,
  id: string | undefined,
  prepared?: ReturnType<typeof readTableMass>,
): AutoMovieArchetype<AutoMovieArchetypeTable.Affordance, AutoMovieArchetypeTable.Dimension> {
  const { kind, draw } = table;
  const props: AutoMovieArchetypeBuilder.IProps<AutoMovieArchetypeTable.Dimension> = {
    material: "composite",
    acoustic: "wood",
    id,
    name: TABLE_NAMES[kind],
    draw,
  };
  if (prepared !== undefined) {
    const { layout } = prepared;
    const inventory: IArchetypeBuilderParts = createArchetypeBuilderParts(
      draw.archetype,
    );
    // Upright rods and axis-aligned boxes have the same identity rotation.
    // The builder copies centres and materials. Each shape is a scalar record.
    for (const [i, name] of layout.names.entries())
      addArchetypeBuilderPart(
        inventory, name, { type: "primitive", shape: { ...layout.shapes[i]! } },
        layout.centres[i]!, undefined, layout.options[i],
      );
    return buildArchetypeModel(
      props,
      inventory,
      TABLE_AFFORDANCES.map((site) => tableAffordance(top, site)),
      [],
      [],
      undefined,
      table.mass,
      undefined,
      prepared.resolved(),
    );
  }
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeTable.Affordance,
    AutoMovieArchetypeTable.Dimension
  > = new AutoMovieArchetypeBuilder(props);
  emitTableSolids(top, builder);
  for (const site of TABLE_AFFORDANCES)
    builder.affordance(tableAffordance(top, site));
  return builder.build(table.mass);
}
