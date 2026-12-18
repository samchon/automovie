import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRack } from "../../gym/AutoMovieArchetypeRack";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { RACK_HOOK } from "./RACK_HOOK";
import { RACK_LIP } from "./RACK_LIP";
import { RACK_POST } from "./RACK_POST";
import { RACK_SEAT } from "./RACK_SEAT";

/** Two uprights, each with a hook toward the lifter at `-Z`. */
export function declareRack(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeRack.Dimension,
    { kind: AutoMovieArchetypeRack.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRack.Affordance,
  AutoMovieArchetypeRack.Dimension
> {
  const { height, width, rest, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRack.Dimension, number>
  >;
  const sides = [
    { name: "left", x: sumArchetypeTerms([0.5, width]) },
    { name: "right", x: sumArchetypeTerms([-0.5, width]) },
  ] as const;
  return {
    id,
    name: "squat rack",
    dimensions,
    parts: sides.flatMap(({ name }): IAutoMovieModelElement[] => [
      {
        id: `upright-${name}`,
        color: "#5a5f66",
        shape: { type: "box", width: RACK_POST, height, depth: RACK_POST },
      },
      {
        id: `hook-${name}`,
        color: "#b8bcc2",
        shape: {
          type: "box",
          width: RACK_POST,
          height: RACK_LIP,
          depth: RACK_HOOK,
        },
      },
    ]),
    connections: sides.flatMap(({ name, x }): IAutoMovieModelConnection[] => [
      {
        parent: { part: null, offset: { x } },
        child: { part: `upright-${name}`, align: { y: "min" } },
      },
      {
        parent: {
          part: `upright-${name}`,
          align: { y: "min", z: "min" },
          offset: { y: rest },
          reach: { y: -RACK_SEAT },
        },
        child: { part: `hook-${name}`, align: { y: "max", z: "max" } },
      },
    ]),
    sites: [
      {
        id: "rest",
        kind: "ledge",
        at: {
          part: null,
          offset: { y: rest, z: -RACK_POST / 2 },
          reach: { z: -RACK_HOOK / 2 },
        },
        width,
        depth: RACK_HOOK,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
