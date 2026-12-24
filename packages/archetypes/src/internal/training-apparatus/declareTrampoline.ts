import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { touching } from "../contact-surfaces/touching";
import { TRAMPOLINE_MARGIN } from "./TRAMPOLINE_MARGIN";

/**
 * A bed hung by a row of springs along each side inside a frame of four rails on
 * four legs.
 */
export function declareTrampoline(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeTrampoline.Dimension>,
  params: Pick<AutoMovieArchetypeTrampoline.IParams, "location" | "id"> & {
    readonly springs: AutoMovieArchetypeTrampoline.ISprings;
  },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrampoline.Affordance,
  AutoMovieArchetypeTrampoline.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const bedThickness = { dimension: "bedThickness" } as const;
  const railRadius = { dimension: "railRadius" } as const;
  const floor = { operator: "*", left: -1, right: height } as const;
  // The regulation margin runs to the outside of the rail, not its axis.
  const inset = {
    operator: "-",
    left: TRAMPOLINE_MARGIN,
    right: railRadius,
  } as const;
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
  type Element = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTrampoline.Dimension>;
  const springs = (
    [
      { name: "left", from: { x: "max", z: "min" }, to: { x: "max", z: "max" }, out: { x: 1, z: 0 }, count: params.springs.side },
      { name: "right", from: { x: "min", z: "min" }, to: { x: "min", z: "max" }, out: { x: -1, z: 0 }, count: params.springs.side },
      { name: "front", from: { x: "min", z: "max" }, to: { x: "max", z: "max" }, out: { x: 0, z: 1 }, count: params.springs.end },
      { name: "back", from: { x: "min", z: "min" }, to: { x: "max", z: "min" }, out: { x: 0, z: -1 }, count: params.springs.end },
    ] as const
  ).flatMap(({ name, from, to, out, count }) =>
    Array.from({ length: count }, (_, index): Element => ({
      id: `spring-${name}-${index + 1}`,
      color: "#c3c7cc",
      shape: {
        type: "strut",
        radius: SPRING,
        from: {
          part: "bed",
          align: { ...from, y: "max" },
          spread: { to: { part: "bed", align: { ...to, y: "max" } }, index, count },
          // Its hook holds the bed's hem, a coil's radius in from the edge.
          offset: { x: -out.x * SPRING, z: -out.z * SPRING },
        },
        to: {
          part: "bed",
          align: { ...from, y: "max" },
          spread: { to: { part: "bed", align: { ...to, y: "max" } }, index, count },
          offset: {
            x: { operator: "*", left: out.x, right: inset },
            z: { operator: "*", left: out.z, right: inset },
          },
        },
      },
    })),
  );
  return {
    type: "model", location: params.location, id: params.id ?? "trampoline",
    name: "trampoline",
    draw,
    parts: [
      {
        // @todo Waits for the engine's sheet held by springs: a stretched cloth
        // that gives way between elastic holders. Then the bed yields by its
        // cloth and its springs in place of this stiff plate.
        id: "bed",
        color: "#1d1d1f",
        shape: { type: "box", width, height: bedThickness, depth: length },
      },
      ...springs,
      ...rails.map(
        (
          { name, from, to },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTrampoline.Dimension> => ({
          id: `rail-${name}`,
          color: "#3c6fb4",
          shape: {
            type: "strut",
            radius: railRadius,
            from: { part: from, align: { y: "max" } },
            to: { part: to, align: { y: "max" } },
          },
        }),
      ),
      ...legs.map(
        (
          { name, x, z, out },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTrampoline.Dimension> => ({
          id: name,
          color: "#3c6fb4",
          shape: {
            type: "strut",
            radius: railRadius,
            from: {
              part: "bed",
              align: { x, y: "max", z },
              offset: {
                x: { operator: "*", left: out.x, right: inset },
                y: floor,
                z: { operator: "*", left: out.z, right: inset },
              },
            },
            to: {
              part: "bed",
              align: { x, y: "max", z },
              offset: {
                x: { operator: "*", left: out.x, right: inset },
                z: { operator: "*", left: out.z, right: inset },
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
    sites: touching([
      {
        id: "bed",
        kind: "surface",
        at: { part: "bed", align: { y: "max" } },
        width,
        depth: length,
      },
    ]),
    physics: { mass, material: "steel" },
  };
}

/** Authored radius of a spring's coil, metres. */
const SPRING: number = 0.006;
