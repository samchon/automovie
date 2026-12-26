import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { carvedForm } from "../detail-forms/carvedForm";
import { lippedWall } from "../detail-forms/lippedWall";

type Dimension = AutoMovieArchetypePetBowl.Dimension;

/** The curved wall of a floor bowl, or the lipped cup and dished handle of a scoop. */
export function detailPetBowl(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypePetBowl.Affordance, Dimension>,
  kind: AutoMovieArchetypePetBowl.IParams["kind"],
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  if (kind === "foodBag") return [];
  const quantityOf = quantity<Dimension>;
  const wall = quantityOf("wallThickness");
  if (kind === "bowl") return lippedWall(model, /^wall$/, { rows: [[0, 0], [0.16, 0.03], [0.4, 0.24], [0.7, 0.62]] });
  return [
    ...lippedWall(model, /^wall$/, { rows: [[0, 0], [0.1, 0.16], [0.3, 0.4], [0.7, 0.78]], bead: scaled(0.4, wall) }),
    {
      part: "handle",
      // Thin where the thumb lies before the cup, and round at its end.
      form: carvedForm("y", [
        [0, 1, 1, 3], [0.12, 0.7, 0.86, 3], [0.36, 0.66, 0.9, 3], [0.56, 1, 1, 3], [0.88, 1, 1, 3], [0.97, 0.8, 0.8, 2.6], [1, 0.5, 0.44],
      ])<Dimension>({
        size: { x: quantityOf("handleWidth"), y: quantityOf("handleLength"), z: quantityOf("handleThickness") },
      }),
    },
  ];
}
