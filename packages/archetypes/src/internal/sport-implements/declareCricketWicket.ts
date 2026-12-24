import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelFragment,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

type Dimension = AutoMovieArchetypeCricketWicket.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * One side of a stump's domed top beside the groove, as shares of the stump's
 * radius: five points of the circle, at its foot and at the authored smaller
 * outline it rounds to. Each keeps clear of the groove by 0.342 of the radius.
 */
const DOME_FOOT: readonly (readonly [x: number, z: number])[] = [
  [0.94, 0.342],
  [0.643, 0.766],
  [0, 1],
  [-0.643, 0.766],
  [-0.94, 0.342],
];
const DOME_TOP: readonly (readonly [x: number, z: number])[] = [
  [0.658, 0.342],
  [0.45, 0.639],
  [0, 0.803],
  [-0.45, 0.639],
  [-0.658, 0.342],
];

/**
 * Three stumps across X about the origin, their domed tops grooved along X, and
 * two bails that lie in the grooves and leave when they are knocked off.
 */
export function declareCricketWicket(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeCricketWicket.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCricketWicket.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.cricketWicket, ...params.colors };
  const diameter = quantity<Dimension>("diameter");
  const radius = scaled(0.5, diameter);
  const groove = quantity<Dimension>("groove");
  const barrel = scaled(0.5, quantity<Dimension>("barrelLength"));
  const spigot = scaled(0.5, quantity<Dimension>("spigotDiameter"));
  // The outer stumps' places, to either side of the middle one.
  const offset = (side: number): Measure =>
    scaled(side * 0.5, difference(quantity<Dimension>("width"), diameter));
  const stumps = [
    { name: "leftStump", x: offset(-1) },
    { name: "middleStump", x: 0 },
    { name: "rightStump", x: offset(1) },
  ] as const;
  const cheeks = [
    { name: "Front", sign: 1 },
    { name: "Back", sign: -1 },
  ] as const;
  // A bail lies on two neighbouring stumps, midway between them, its longer
  // spigot on the outer one.
  const bails =
    params.bails === false
      ? []
      : ([
          { name: "leftBail", sign: -1, from: "leftStump", to: "middleStump" },
          { name: "rightBail", sign: 1, from: "middleStump", to: "rightStump" },
        ] as const);
  const seat = (
    from: string,
    to: string,
    x: Measure,
  ): Node<IAutoMovieModelAnchor> => ({
    part: from,
    align: { y: "max" },
    spread: {
      index: 0,
      count: 1,
      to: { part: to, align: { y: "max" } },
      space: "around",
    },
    offset: { x, y: spigot },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cricketWicket",
    name: "cricket wicket",
    draw,
    parts: [
      ...stumps.flatMap(({ name, x }): Node<IAutoMovieModelElement>[] => [
        {
          // Up to the bottom of the groove.
          id: name,
          color: colors.wood,
          shape: {
            type: "strut",
            radius,
            from: {
              part: null,
              offset: {
                x,
                y: params.buried === undefined ? 0 : scaled(-1, quantity<Dimension>("buried")),
              },
            },
            to: {
              part: null,
              offset: { x, y: difference(quantity<Dimension>("height"), groove) },
            },
          },
        },
        ...cheeks.map(
          ({ name: side, sign }): Node<IAutoMovieModelElement> => ({
            id: name + side,
            color: colors.wood,
            shape: {
              type: "loft",
              outer: [DOME_FOOT, DOME_TOP].map((section, level) =>
                section.map(([along, across]) => ({
                  x: scaled(sign * along, radius),
                  y: level === 0 ? 0 : groove,
                  z: scaled(sign * across, radius),
                })),
              ),
            },
          }),
        ),
      ]),
      ...bails.flatMap((
        { name, sign, from, to },
      ): Node<IAutoMovieModelElement>[] => [
        {
          id: name,
          color: colors.wood,
          shape: {
            type: "strut",
            radius: scaled(0.5, quantity<Dimension>("barrelDiameter")),
            from: seat(from, to, scaled(-1, barrel)),
            to: seat(from, to, barrel),
          },
        },
        {
          id: `${name}Spigot`,
          color: colors.wood,
          shape: {
            type: "strut",
            radius: spigot,
            from: seat(from, to, scaled(-sign, sum(barrel, quantity<Dimension>("shortSpigot")))),
            to: seat(from, to, scaled(sign, sum(barrel, quantity<Dimension>("longSpigot")))),
          },
        },
      ]),
    ],
    connections: stumps.flatMap(({ name }) =>
      cheeks.map(({ name: side }) => ({
        parent: { part: name, align: { y: "max" as const }, axes: "model" as const },
        child: { part: name + side },
      })),
    ),
    sites: touching([
      ...stumps.map(
        (
          { name },
        ): Node<IAutoMovieModelSite<AutoMovieArchetypeCricketWicket.Affordance>> => ({
          id: name,
          at: { part: name },
        }),
      ),
      ...bails.map(
        (
          { name },
        ): Node<IAutoMovieModelSite<AutoMovieArchetypeCricketWicket.Affordance>> => ({
          id: name,
          at: { part: name },
        }),
      ),
    ]),
    ...(bails.length === 0
      ? {}
      : {
          relations: [
            {
              // Each barrel hangs between two stumps.
              type: "apart",
              things: bails.map(({ name }) => name),
              from: stumps.flatMap(({ name }) => [name, `${name}Front`, `${name}Back`]),
            },
            {
              // Each spigot lies in the grooves.
              type: "apart",
              things: bails.map(({ name }) => `${name}Spigot`),
              from: stumps.flatMap(({ name }) => [`${name}Front`, `${name}Back`]),
            },
            // The two bails share the middle stump.
            { type: "apart", things: ["leftBailSpigot"], from: ["rightBailSpigot"] },
          ] satisfies Node<IAutoMovieModelRelation>[],
          fragments: bails.map(
            ({ name }): Node<IAutoMovieModelFragment> => ({
              id: `${name}Off`,
              parts: [name, `${name}Spigot`],
              sites: [name],
            }),
          ),
        }),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "wood",
      ...(params.dislodge === undefined || bails.length === 0
        ? {}
        : { outcome: { fracture: params.dislodge } }),
    },
  };
}
