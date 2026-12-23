import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * A square raised platform with a post at each corner and ropes between them at
 * the given levels, each rope at its level's share of the highest.
 *
 * @todo The ropes stay straight when a body leans on them. The engine's elastic
 *   line, which gives by its load and springs back, replaces the stiff ropes.
 */
export function declareRing(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRing.Dimension>,
  params: Pick<AutoMovieArchetypeRing.IParams, "id" | "location">,
  levels: readonly number[],
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRing.Affordance,
  AutoMovieArchetypeRing.Dimension
> {
  const size = { dimension: "size" } as const;
  const platform = { dimension: "platform" } as const;
  const topRope = { dimension: "topRope" } as const;
  const mass = { dimension: "mass" } as const;
  const postDiameter = { dimension: "postDiameter" } as const;
  const apron = quantity<AutoMovieArchetypeRing.Dimension>("apron");
  const rope = quantity<AutoMovieArchetypeRing.Dimension>("rope");
  const deck = sum(size, scaled(2, apron));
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
  const highest: number = Math.max(...levels);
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
              offset: { x: scaled(inset.x, apron), z: scaled(inset.z, apron) },
            },
            to: {
              part: "platform",
              align: { x, y: "max", z },
              offset: {
                x: scaled(inset.x, apron),
                y: topRope,
                z: scaled(inset.z, apron),
              },
            },
          },
        }),
      ),
      ...levels.flatMap((level: number, index: number) =>
        sides.map(
          (side): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeRing.Dimension> => ({
            id: `${side.name}Rope${index + 1}`,
            color: "#b22222",
            shape: {
              type: "strut",
              radius: scaled(0.5, rope),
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
          part: `${side.name}Rope${levels.indexOf(highest) + 1}`,
          axes: "model" as const,
          facing: { out: side.out, along: side.along },
        },
        grip: "power" as const,
        aperture: rope,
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
    relations: [{ type: "on", things: corners.map(({ id }) => `${id}Post`), of: "platform" }],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
