import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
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
  params: AutoMovieArchetypeCargoPod.IParams = {},
  seed?: number,
  saved: boolean = false,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCargoPod.Affordance,
  AutoMovieArchetypeCargoPod.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawScenicContainer("cargoPod", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, depth, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeCargoPod.Dimension, number>
  >;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: SCENIC_CONTAINER_NAMES.cargoPod,
    dimensions: dimensions.value,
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
  });
}
