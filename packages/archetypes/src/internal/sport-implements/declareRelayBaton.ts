import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";

/** A smooth round tube standing on its back end. */
export function declareRelayBaton(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRelayBaton.Dimension>,
  params: AutoMovieArchetypeRelayBaton.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRelayBaton.Affordance,
  AutoMovieArchetypeRelayBaton.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "relayBaton",
    name: "relay baton",
    draw,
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
