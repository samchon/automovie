import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTray } from "../../props/AutoMovieArchetypeTray";
import { TrayRecipe } from "./TrayRecipe";

import type { TrayConstructionBasketContact } from "./TrayConstructionBasketContact";
import { drawTrayConstruction } from "./drawTrayConstruction";

/**
 * Build a deep carry basket with an overhead grip.
 */
export function basketTrayConstruction(
  params: Omit<AutoMovieArchetypeTray.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<TrayConstructionBasketContact, AutoMovieArchetypeTray.Dimension> {
  const { builder, d }: ReturnType<typeof drawTrayConstruction<TrayConstructionBasketContact>> =
    drawTrayConstruction<TrayConstructionBasketContact>("basket", params, seed);
  const hz: number = d.depth / 2;
  const bar: number = d.height + TrayRecipe.CLEARANCE;
  for (const [id, sign] of [
    ["frontPost", 1],
    ["backPost", -1],
  ] as const)
    builder.rod(
      id,
      TrayRecipe.GRIP / 2,
      AutoMovieEngineVector3.create(
        0,
        d.height,
        sign * (hz - TrayRecipe.WALL / 2),
      ),
      AutoMovieEngineVector3.create(
        0,
        bar,
        sign * (hz - TrayRecipe.WALL / 2),
      ),
      { color: "#b08d57" },
    );
  builder.rod(
    "handle",
    TrayRecipe.GRIP / 2,
    AutoMovieEngineVector3.create(0, bar, -hz + TrayRecipe.WALL / 2),
    AutoMovieEngineVector3.create(0, bar, hz - TrayRecipe.WALL / 2),
    { color: "#b08d57" },
  );
  builder.affordance({
    id: "handle",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, bar, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: TrayRecipe.GRIP,
    length: d.depth - 2 * TrayRecipe.WALL,
  });
  return builder.build(d.mass);
}
