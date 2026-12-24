import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { TRAMPOLINE_MARGIN } from "./TRAMPOLINE_MARGIN";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/**
 * A bed hung by a row of springs along each side inside a frame of four rails on
 * four legs.
 *
 * A bed whose cloth was measured is one limp sheet, fast along its four edges. Without
 * that it is a plate that goes down as a whole, and the springs follow it.
 */
export function declareTrampoline(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeTrampoline.Dimension>,
  params: Pick<AutoMovieArchetypeTrampoline.IParams, "location" | "id" | "cloth" | "colors"> & {
    readonly springs: AutoMovieArchetypeTrampoline.ISprings;
  },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrampoline.Affordance,
  AutoMovieArchetypeTrampoline.Dimension
> {
  const colors = { ...TRAINING_COLORS.trampoline, ...params.colors };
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
  const half = { x: { operator: "*", left: 0.5, right: width }, z: { operator: "*", left: 0.5, right: length } } as const;
  const edges = [
    { id: "hemLeft", side: { x: 1, z: 0 }, along: { x: 0, y: 0, z: 1 }, run: length },
    { id: "hemRight", side: { x: -1, z: 0 }, along: { x: 0, y: 0, z: 1 }, run: length },
    { id: "hemFront", side: { x: 0, z: 1 }, along: { x: 1, y: 0, z: 0 }, run: width },
    { id: "hemBack", side: { x: 0, z: -1 }, along: { x: 1, y: 0, z: 0 }, run: width },
  ] as const;
  const { cloth } = params;
  const springs = (
    [
      { name: "left", from: { x: "max", z: "min" }, to: { x: "max", z: "max" }, out: { x: 1, z: 0 }, count: params.springs.side },
      { name: "right", from: { x: "min", z: "min" }, to: { x: "min", z: "max" }, out: { x: -1, z: 0 }, count: params.springs.side },
      { name: "front", from: { x: "min", z: "max" }, to: { x: "max", z: "max" }, out: { x: 0, z: 1 }, count: params.springs.end },
      { name: "back", from: { x: "min", z: "min" }, to: { x: "max", z: "min" }, out: { x: 0, z: -1 }, count: params.springs.end },
    ] as const
  ).flatMap(({ name, from, to, out, count }) =>
    Array.from({ length: count }, (
      _,
      index,
    ): IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, AutoMovieArchetypeTrampoline.Dimension> => ({
      id: `spring-${name}-${index + 1}`,
      color: colors.springs,
      radius: SPRING,
      from: {
        part: "bed",
        align: { ...from, y: "max" },
        spread: { to: { part: "bed", align: { ...to, y: "max" } }, index, count },
        // Its hook holds the bed's hem, a coil's radius in from the edge.
        offset: { x: -out.x * SPRING, z: -out.z * SPRING },
      },
      // Straight out at rest, on the axis of the rail.
      to: {
        part: null,
        spread: {
          course: {
            type: "line",
            along: out.x === 0 ? "x" : "z",
            align: "center",
            length: out.x === 0 ? width : length,
          },
          index,
          count,
        },
        offset: {
          x: { operator: "*", left: out.x, right: { operator: "+", left: half.x, right: inset } },
          y: height,
          z: { operator: "*", left: out.z, right: { operator: "+", left: half.z, right: inset } },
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
        id: "bed",
        color: colors.bed,
        shape: { type: "box", width, height: bedThickness, depth: length },
        ...sheetOf(cloth, "z", edges.map(({ id }) => id)),
      },
      ...rails.map(
        (
          { name, from, to },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTrampoline.Dimension> => ({
          id: `rail-${name}`,
          color: colors.frame,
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
          color: colors.frame,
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
    lines: springs,
    joints:
      cloth === undefined
        ? [
            {
              id: "dip",
              kind: "slider",
              at: {
                part: null,
                offset: { y: height },
                facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
              },
              travel: { dimension: "dip" },
              carries: ["bed"],
            },
          ]
        : [],
    sites: touching([
      {
        id: "bed",
        at: { part: "bed", align: { y: "max" } },
        width,
        depth: length,
      },
      ...(cloth === undefined ? [] : edges).map(({ id, side, along, run }) => ({
        id,
        at: {
          part: null,
          offset: {
            x: { operator: "*", left: side.x, right: half.x } as const,
            y: height,
            z: { operator: "*", left: side.z, right: half.z } as const,
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along },
        },
        width: run,
        depth: 4 * SPRING,
      })),
    ]),
    physics: { mass, material: "steel" },
  };
}

/** Authored radius of a spring's coil, metres. */
const SPRING: number = 0.006;
