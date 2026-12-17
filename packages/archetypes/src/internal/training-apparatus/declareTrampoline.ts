import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../gym/AutoMovieArchetypeTrampoline";
import { TRAMPOLINE_BED } from "./TRAMPOLINE_BED";
import { TRAMPOLINE_MARGIN } from "./TRAMPOLINE_MARGIN";
import { TRAMPOLINE_RAIL } from "./TRAMPOLINE_RAIL";

/** A sprung bed inside a frame of four rails on four legs. */
export function declareTrampoline(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeTrampoline.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrampoline.Affordance,
  AutoMovieArchetypeTrampoline.Dimension
> {
  const { height, width, length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTrampoline.Dimension, number>
  >;
  const x: number = width / 2 + TRAMPOLINE_MARGIN;
  const z: number = length / 2 + TRAMPOLINE_MARGIN;
  const rails = [
    { name: "left", from: "leg-3", to: "leg-1" },
    { name: "right", from: "leg-4", to: "leg-2" },
    { name: "front", from: "leg-2", to: "leg-1" },
    { name: "back", from: "leg-4", to: "leg-3" },
  ] as const;
  const legs = [
    { name: "leg-1", x, z },
    { name: "leg-2", x: -x, z },
    { name: "leg-3", x, z: -z },
    { name: "leg-4", x: -x, z: -z },
  ] as const;
  return {
    id,
    name: "trampoline",
    dimensions,
    parts: [
      {
        id: "bed",
        color: "#1d1d1f",
        shape: { type: "box", width, height: TRAMPOLINE_BED, depth: length },
      },
      ...rails.map(
        ({ name, from, to }): IAutoMovieModelElement => ({
          id: `rail-${name}`,
          color: "#3c6fb4",
          shape: {
            type: "strut",
            radius: TRAMPOLINE_RAIL,
            from: { part: from, align: { y: "max" } },
            to: { part: to, align: { y: "max" } },
          },
        }),
      ),
      ...legs.map(
        (leg): IAutoMovieModelElement => ({
          id: leg.name,
          color: "#3c6fb4",
          shape: {
            type: "strut",
            radius: TRAMPOLINE_RAIL,
            from: { part: null, offset: { x: leg.x, z: leg.z } },
            to: { part: null, offset: { x: leg.x, y: height, z: leg.z } },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "bed", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "bed",
        kind: "surface",
        at: { part: "bed", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
