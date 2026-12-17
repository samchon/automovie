import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../gym/AutoMovieArchetypeRing";
import { RING_APRON } from "./RING_APRON";
import { RING_LEVELS } from "./RING_LEVELS";
import { RING_POST } from "./RING_POST";
import { RING_ROPE } from "./RING_ROPE";

/** A square raised platform with a post at each corner and ropes between them. */
export function declareRing(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeRing.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRing.Affordance,
  AutoMovieArchetypeRing.Dimension
> {
  const { size, platform, topRope, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRing.Dimension, number>
  >;
  const half: number = size / 2;
  const corners = [
    { id: "corner1", x: half, z: half },
    { id: "corner2", x: -half, z: half },
    { id: "corner3", x: -half, z: -half },
    { id: "corner4", x: half, z: -half },
  ] as const;
  const x = { x: 1, y: 0, z: 0 };
  const z = { x: 0, y: 0, z: 1 };
  // Each rope runs toward positive X or Z between two posts and faces the canvas.
  const sides = [
    { name: "north", from: "corner2", to: "corner1", along: x, out: { x: 0, y: 0, z: -1 } },
    { name: "south", from: "corner3", to: "corner4", along: x, out: { x: 0, y: 0, z: 1 } },
    { name: "east", from: "corner4", to: "corner1", along: z, out: { x: -1, y: 0, z: 0 } },
    { name: "west", from: "corner3", to: "corner2", along: z, out: { x: 1, y: 0, z: 0 } },
  ] as const;
  const highest: number = RING_LEVELS.at(-1)!;
  return {
    id,
    name: "ring",
    dimensions,
    parts: [
      {
        id: "platform",
        color: "#3a3d42",
        shape: {
          type: "box",
          width: size + 2 * RING_APRON,
          height: platform,
          depth: size + 2 * RING_APRON,
        },
      },
      ...corners.map(
        (corner): IAutoMovieModelElement => ({
          id: `${corner.id}Post`,
          color: "#c9ccd1",
          shape: {
            type: "strut",
            radius: RING_POST / 2,
            from: {
              part: "platform",
              align: { y: "max" },
              offset: { x: corner.x, z: corner.z },
            },
            to: {
              part: "platform",
              align: { y: "max" },
              offset: { x: corner.x, y: topRope, z: corner.z },
            },
          },
        }),
      ),
      ...RING_LEVELS.flatMap((level: number, index: number) =>
        sides.map(
          (side): IAutoMovieModelElement => ({
            id: `${side.name}Rope${index + 1}`,
            color: "#b22222",
            shape: {
              type: "strut",
              radius: RING_ROPE / 2,
              from: {
                part: `${side.from}Post`,
                align: { y: "min" },
                offset: { y: (topRope * level) / highest },
              },
              to: {
                part: `${side.to}Post`,
                align: { y: "min" },
                offset: { y: (topRope * level) / highest },
              },
            },
          }),
        ),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "platform", align: { y: "min" } },
      },
    ],
    sites: [
      ...corners.map((corner) => ({
        id: corner.id,
        kind: "surface" as const,
        at: {
          part: `${corner.id}Post`,
          align: { y: "max" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      })),
      ...sides.map((side) => ({
        id: `${side.name}Rope` as const,
        kind: "bar" as const,
        symmetry: "round" as const,
        at: {
          part: `${side.name}Rope${RING_LEVELS.length}`,
          axes: "model" as const,
          facing: { out: side.out, along: side.along },
        },
        grip: "power" as const,
        aperture: RING_ROPE,
        length: size,
      })),
      {
        id: "canvas",
        kind: "surface",
        at: { part: "platform", align: { y: "max" } },
        width: size,
        depth: size,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
