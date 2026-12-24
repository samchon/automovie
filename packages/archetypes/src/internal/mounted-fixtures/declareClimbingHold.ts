import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { touching } from "../contact-surfaces/touching";

/** A ledge on a wall, gripped by its upper front lip and stood on by its top. */
export function declareClimbingHold(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
  color: string,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClimbingHold.Affordance,
  Dimension
> {
  const width: Quantity = { dimension: "width" };
  const rise: Quantity = { dimension: "rise" };
  const depth: Quantity = { dimension: "depth" };
  return {
    type: "model",
    location,
    id: id ?? "climbingHold",
    name: "climbing hold",
    draw,
    parts: [
      {
        id: "ledge",
        color,
        shape: { type: "box", width, height: rise, depth },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "ledge", align: { y: "min", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        grip: "hook",
        at: {
          part: "ledge",
          align: { y: "max", z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        length: width,
      },
      {
        id: "toe",
        kind: "surface",
        at: { part: "ledge", align: { y: "max" } },
        width,
        depth,
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeClimbingHold.Dimension;

type Quantity = IAutoMovieModelDeclaration.IQuantity<Dimension>;
