import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

/**
 * A square raised platform with a post at each corner and ropes round it at the
 * given levels, each rope at its level's share of the highest. Ties hold the ropes'
 * corners to the posts, which stand farther out; they vanish where a post stands at
 * the corner itself.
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
  const postInset = quantity<AutoMovieArchetypeRing.Dimension>("postInset");
  const rope = quantity<AutoMovieArchetypeRing.Dimension>("rope");
  const deck = sum(size, scaled(2, apron));
  // The posts and the ropes' corners lie in from the corners of the platform's top.
  const corners = [
    { id: "corner1", x: "max", z: "max", in: { x: -1, z: -1 } },
    { id: "corner2", x: "min", z: "max", in: { x: 1, z: -1 } },
    { id: "corner3", x: "min", z: "min", in: { x: 1, z: 1 } },
    { id: "corner4", x: "max", z: "min", in: { x: -1, z: 1 } },
  ] as const;
  type Expr = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeRing.Dimension>;
  const over = (
    { x, z, in: way }: (typeof corners)[number], inset: Expr, height: Expr,
  ) => ({
    part: "platform",
    align: { x, y: "max" as const, z },
    offset: { x: scaled(way.x, inset), y: height, z: scaled(way.z, inset) },
  });
  const x = { x: 1, y: 0, z: 0 };
  const z = { x: 0, y: 0, z: 1 };
  // Each rope runs toward positive X or Z between two corners and faces the canvas.
  const [first, second, third, fourth] = corners;
  const sides = [
    {
      name: "north",
      from: second,
      to: first,
      along: x,
      out: { x: 0, y: 0, z: -1 },
    },
    {
      name: "south",
      from: third,
      to: fourth,
      along: x,
      out: { x: 0, y: 0, z: 1 },
    },
    {
      name: "east",
      from: fourth,
      to: first,
      along: z,
      out: { x: -1, y: 0, z: 0 },
    },
    {
      name: "west",
      from: third,
      to: second,
      along: z,
      out: { x: 1, y: 0, z: 0 },
    },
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
        (
          corner,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeRing.Dimension> => ({
          id: `${corner.id}Post`,
          color: "#c9ccd1",
          shape: {
            type: "strut",
            radius: { operator: "*", left: 0.5, right: postDiameter },
            from: over(corner, postInset, 0),
            to: over(corner, postInset, topRope),
          },
        }),
      ),
      ...levels.flatMap(
        (
          level: number,
          index: number,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeRing.Dimension>[] => {
          const height = scaled(level / highest, topRope);
          return [
            ...sides.map((side) => ({
              id: `${side.name}Rope${index + 1}`,
              color: "#b22222",
              shape: {
                type: "strut" as const,
                radius: scaled(0.5, rope),
                from: over(side.from, apron, height),
                to: over(side.to, apron, height),
              },
            })),
            ...corners.map((corner) => ({
              id: `${corner.id}Tie${index + 1}`,
              color: "#c9ccd1",
              shape: {
                type: "strut" as const,
                radius: scaled(0.5, rope),
                from: over(corner, postInset, height),
                to: over(corner, apron, height),
                vanish: true as const,
              },
            })),
          ];
        },
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "platform", align: { y: "min" } },
      },
    ],
    sites: touching([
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
    ]),
    relations: [{ type: "on", things: corners.map(({ id }) => `${id}Post`), of: "platform" }],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
