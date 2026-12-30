import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { saggingBar } from "../rig-ties/saggingBar";
import { SUSPENDED_COLORS } from "./SUSPENDED_COLORS";

/**
 * A square raised platform with a post at each corner and ropes round it at the
 * given levels, each rope at its level's share of the highest. Ties hold the ropes'
 * corners to the posts, which stand farther out; they vanish where a post stands at
 * the corner itself.
 *
 * With a stated give each rope runs straight from either corner to what leans on its
 * middle, as far outward as its own channel says.
 */
export function declareRing(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRing.Dimension>,
  params: Pick<AutoMovieArchetypeRing.IParams, "id" | "location" | "give" | "colors">,
  levels: readonly number[],
  highest: IAutoMovieModelDeclaration.IArithmetic<never>,
  grips: readonly IAutoMovieModelDeclaration.IArithmetic<never>[],
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRing.Affordance,
  AutoMovieArchetypeRing.Dimension
> {
  const colors = { ...SUSPENDED_COLORS.ring, ...params.colors };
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
      lean: -1,
    },
    {
      name: "south",
      from: third,
      to: fourth,
      along: x,
      out: { x: 0, y: 0, z: 1 },
      lean: 1,
    },
    {
      name: "east",
      from: fourth,
      to: first,
      along: z,
      out: { x: -1, y: 0, z: 0 },
      lean: 1,
    },
    {
      name: "west",
      from: third,
      to: second,
      along: z,
      out: { x: 1, y: 0, z: 0 },
      lean: -1,
    },
  ] as const;
  // A level rope has its own X upward, so a turn about it takes the middle sideways.
  const gives = params.give === undefined
    ? []
    : sides.flatMap(({ name, lean }) =>
        levels.map((_, index) =>
          saggingBar<AutoMovieArchetypeRing.Dimension>({
            part: `${name}Rope${index + 1}`,
            span: size,
            sag: { dimension: "give" },
            about: { x: lean, y: 0, z: 0 },
            wire: true,
          }),
        ),
      );
  return {
    type: "model", location: params.location, id: params.id ?? "ring",
    name: "ring",
    draw,
    ...(gives.length > 0 && {
      bends: gives.map(({ bend }) => bend),
      rig: { channels: gives.flatMap(({ channels }) => channels) },
    }),
    parts: [
      {
        id: "platform",
        color: colors.platform,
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
          color: colors.posts,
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
          const height = scaled(quotient<AutoMovieArchetypeRing.Dimension>(level, highest), topRope);
          return [
            ...sides.map((side) => ({
              id: `${side.name}Rope${index + 1}`,
              color: colors.ropes,
              shape: {
                type: "strut" as const,
                radius: scaled(0.5, rope),
                from: over(side.from, apron, height),
                to: over(side.to, apron, height),
              },
            })),
            ...corners.map((corner) => ({
              id: `${corner.id}Tie${index + 1}`,
              color: colors.posts,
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
    // A tie runs from its post's axis to the corner where two ropes meet.
    fits: [
      ...corners.map(({ id }) => ({
        parts: [`${id}Post`, ...levels.map((_, index) => `${id}Tie${index + 1}`)],
        depth: scaled(0.5, postDiameter),
      })),
      ...levels.map((_, index) => ({
        parts: [
          ...sides.map(({ name }) => `${name}Rope${index + 1}`),
          ...corners.map(({ id }) => `${id}Tie${index + 1}`),
        ],
        depth: scaled(0.5, rope),
      })),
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
        at: {
          part: `${corner.id}Post`,
          align: { y: "max" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      })),
      ...levels.flatMap((_, index) => sides.map((side) => ({
        id: `${side.name}Rope` as const,
        enabled: grips[index]!,
        symmetry: "round" as const,
        at: {
          part: `${side.name}Rope${index + 1}`,
          axes: "model" as const,
          facing: { out: side.out, along: side.along },
        },
        aperture: rope,
        length: size,
      }))),
      {
        id: "canvas",
        at: { part: "platform", align: { y: "max" } },
        width: size,
        depth: size,
      },
    ]),
    relations: [{ type: "on", things: corners.map(({ id }) => `${id}Post`), of: "platform" }],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
