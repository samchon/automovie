import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";

/** A smooth round tube standing on its back end. */
export function declareRelayBaton(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeRelayBaton.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRelayBaton.Affordance,
  AutoMovieArchetypeRelayBaton.Dimension
> {
  const { length, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRelayBaton.Dimension, number>
  >;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    { diameter },
  );
  return {
    id,
    name: "relay baton",
    dimensions,
    parts: [
      {
        id: "tube",
        color: "#d4a017",
        shape: { type: "cylinder", radius, height: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "tube", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "tube",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: diameter,
        length,
      },
      {
        id: "front",
        kind: "surface",
        direction: "along",
        at: { part: "tube", align: { y: "max" } },
      },
      {
        id: "back",
        kind: "surface",
        direction: "along",
        at: {
          part: "tube",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "aluminium" },
  };
}
