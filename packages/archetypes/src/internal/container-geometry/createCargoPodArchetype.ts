import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicStack } from "./declareScenicStack";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

/**
 * A faceted fictional pod with a contrasting shell, a flat cap and a socket
 * under its base. A `saved` pod has no such socket.
 */
export function createCargoPodArchetype(
  params: AutoMovieArchetypeCargoPod.IParams,
  seed: number | undefined,
  saved: true,
): IAutoMovieModelDeclaration<"top", AutoMovieArchetypeCargoPod.Dimension>;
export function createCargoPodArchetype(
  params: AutoMovieArchetypeCargoPod.IParams,
  seed: number | undefined,
  saved: false,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCargoPod.Affordance, AutoMovieArchetypeCargoPod.Dimension>;
export function createCargoPodArchetype(
  params: AutoMovieArchetypeCargoPod.IParams,
  seed: number | undefined,
  saved: boolean,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCargoPod.Affordance,
  AutoMovieArchetypeCargoPod.Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicContainer",
    name: SCENIC_CONTAINER_NAMES.cargoPod,
    draw: drawScenicContainer("cargoPod", params, seed),
    ...declareScenicStack(width, depth, height, [
      { id: "base", color: "#313c49", height: 0.24, lower: 0.76, upper: 1 },
      { id: "shell", color: "#518287", height: 0.48, lower: 1, upper: 1 },
      { id: "cap", color: "#d4dbd8", height: 0.28, lower: 1, upper: 0.7 },
    ]),
    sites: [
      declareScenicSupport("top", "cap"),
      ...(saved
        ? []
        : ([
            {
              id: "mount",
              kind: "socket",
              direction: "along",
              at: { part: null },
            },
          ] as const)),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
