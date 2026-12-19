import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTrampoline.Dimension, number>
  >;
  const { height, width, length, mass } = values;
  // The floor, seen from the bed's top.
  const floor: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -1, powers: { height: 1 } }] },
    values,
  );
  const rails = [
    { name: "left", from: "leg-3", to: "leg-1" },
    { name: "right", from: "leg-4", to: "leg-2" },
    { name: "front", from: "leg-2", to: "leg-1" },
    { name: "back", from: "leg-4", to: "leg-3" },
  ] as const;
  // Each leg stands a margin outside a corner of the bed's top.
  const legs = [
    { name: "leg-1", x: "max", z: "max", out: { x: 1, z: 1 } },
    { name: "leg-2", x: "min", z: "max", out: { x: -1, z: 1 } },
    { name: "leg-3", x: "max", z: "min", out: { x: 1, z: -1 } },
    { name: "leg-4", x: "min", z: "min", out: { x: -1, z: -1 } },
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
        ({ name, x, z, out }): IAutoMovieModelElement => ({
          id: name,
          color: "#3c6fb4",
          shape: {
            type: "strut",
            radius: TRAMPOLINE_RAIL,
            from: {
              part: "bed",
              align: { x, y: "max", z },
              offset: {
                x: out.x * TRAMPOLINE_MARGIN,
                y: floor,
                z: out.z * TRAMPOLINE_MARGIN,
              },
            },
            to: {
              part: "bed",
              align: { x, y: "max", z },
              offset: {
                x: out.x * TRAMPOLINE_MARGIN,
                z: out.z * TRAMPOLINE_MARGIN,
              },
            },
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
