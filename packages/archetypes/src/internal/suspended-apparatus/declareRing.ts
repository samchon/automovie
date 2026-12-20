import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { RING_APRON } from "./RING_APRON";
import { RING_LEVELS } from "./RING_LEVELS";
import { RING_ROPE } from "./RING_ROPE";

/** A square raised platform with a post at each corner and ropes between them. */
export function declareRing(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRing.Dimension>,
  params: Pick<AutoMovieArchetypeRing.IParams, "id" | "location">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRing.Affordance,
  AutoMovieArchetypeRing.Dimension
> {
  const size = { dimension: "size" } as const;
  const platform = { dimension: "platform" } as const;
  const topRope = { dimension: "topRope" } as const;
  const mass = { dimension: "mass" } as const;
  const postDiameter = { dimension: "postDiameter" } as const;
  const deck = { operator: "+", left: size, right: 2 * RING_APRON } as const;
  // Each post stands an apron in from a corner of the platform's top.
  const corners = [
    { id: "corner1", x: "max", z: "max", in: { x: -1, z: -1 } },
    { id: "corner2", x: "min", z: "max", in: { x: 1, z: -1 } },
    { id: "corner3", x: "min", z: "min", in: { x: 1, z: 1 } },
    { id: "corner4", x: "max", z: "min", in: { x: -1, z: 1 } },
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
    type: "model", location: params.location, id: params.id ?? "ring",
    name: "ring",
    draw,
    parts: [
      {
        id: "platform",
        color: "#3a3d42",
        shape: {
          type: "box",
          width: deck,
          height: platform,
          depth: deck,
        },
      },
      ...corners.map(
        ({ id: corner, x, z, in: inset }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeRing.Dimension> => ({
          id: `${corner}Post`,
          color: "#c9ccd1",
          shape: {
            type: "strut",
            radius: { operator: "*", left: 0.5, right: postDiameter },
            from: {
              part: "platform",
              align: { x, y: "max", z },
              offset: { x: inset.x * RING_APRON, z: inset.z * RING_APRON },
            },
            to: {
              part: "platform",
              align: { x, y: "max", z },
              offset: {
                x: inset.x * RING_APRON,
                y: topRope,
                z: inset.z * RING_APRON,
              },
            },
          },
        }),
      ),
      ...RING_LEVELS.flatMap((level: number, index: number) =>
        sides.map(
          (side): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeRing.Dimension> => ({
            id: `${side.name}Rope${index + 1}`,
            color: "#b22222",
            shape: {
              type: "strut",
              radius: RING_ROPE / 2,
              from: {
                part: `${side.from}Post`,
                align: { y: { share: level / highest } },
              },
              to: {
                part: `${side.to}Post`,
                align: { y: { share: level / highest } },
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
