import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";

type Dimension = AutoMovieArchetypePell.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/** One upright post on the ground, struck on its `+Z` side. */
export function declarePell(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypePell.Affordance, Dimension> {
  const height: Quantity = { dimension: "height" };
  const diameter: Quantity = { dimension: "diameter" };
  const radius: Quantity = { operator: "*", left: diameter, right: 0.5 };
  return {
    type: "model",
    location,
    id: id ?? "pell",
    name: "pell",
    draw,
    parts: [
      {
        id: "post",
        color: "#a9825a",
        shape: { type: "cylinder", radius, height },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "post", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "target",
        kind: "surface",
        at: {
          part: "post",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: diameter,
        depth: height,
      },
      { id: "top", kind: "surface", at: { part: "post", align: { y: "max" } } },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
