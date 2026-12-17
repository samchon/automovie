import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import type { ITableDraw } from "./ITableDraw";
import type { ITableSlab } from "./ITableSlab";
import type { ITableSolid } from "./ITableSolid";
import type { ITableTopFace } from "./ITableTopFace";

/** Resolve table/top/upper before measuring or emitting any solids. */
export function selectTableTopFace(
  table: ITableDraw,
  solids: readonly ITableSolid[],
): AutoMovieArchetype.IAdmission<ITableTopFace> {
  let errors: IAutoMovieArchetypeError[] | undefined;
  function report(part: string, path: string, reason: string): void {
    (errors ??= []).push(
      createArchetypeError({
        kind: "affordance",
        archetype: "table",
        axis: "top.upper",
        value: part,
        path,
        reason,
        fix: "declare unique part IDs and bind top.upper to one slab",
      }),
    );
  }
  let selected: ITableSlab | undefined;
  let matches: number = 0;
  // The selected arm has at most five nominal IDs. Compare those directly
  // without allocating a map or reading any support dimensions.
  for (let i: number = 0; i < solids.length; ++i) {
    const solid: ITableSolid = solids[i]!;
    const id: string = solid.part;
    for (let j: number = 0; j < i; ++j)
      if (solids[j]!.part === id) {
        report(
          id,
          `solids[${i}].part`,
          `duplicate part ${id} also declared at solids[${j}]`,
        );
        break;
      }
    if (id !== "top") continue;
    ++matches;
    if (solid.type === "slab") selected = solid;
    else report(id, `solids[${i}].type`, "top.upper requires a slab");
  }
  if (matches !== 1)
    report("top", "top.upper", matches === 0 ? "missing top.upper" : "ambiguous top.upper");
  if (errors !== undefined) return refusedArchetypeConstruction(errors);
  return {
    success: true,
    value: {
      solids,
      part: "top",
      height: table.height,
      length: table.length,
      depth: table.depth,
      slab: selected!.thickness,
    },
  };
}
