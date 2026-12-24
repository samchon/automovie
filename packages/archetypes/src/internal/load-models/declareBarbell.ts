import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BARBELL_NAMES } from "./BARBELL_NAMES";

/**
 * A steel bar with a sleeve at each end and the discs loaded on them.
 *
 * The shaft is in pieces, one centred on each hand, so that the collider
 * nearest a grip is the shaft the hand closes on and never a disc.
 *
 * The bar's pieces weigh `mass` together and each side's discs weigh `load`, so
 * the whole weighs their sum, which the compiler reports as the `mass`
 * dimension.
 *
 * @todo The shaft stays straight under its load. The engine's elastic rod, which
 *   bends by its load and springs back, replaces the stiff pieces of the shaft.
 */
export function declareBarbell(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBarbell.Dimension>,
  params: AutoMovieArchetypeBarbell.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarbell.Affordance,
  AutoMovieArchetypeBarbell.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const grip = { dimension: "grip" } as const;
  const hand = { dimension: "hand" } as const;
  const load = { dimension: "load" } as const;
  const disc = { dimension: "disc" } as const;
  const stack = { dimension: "stack" } as const;
  type Dimension = AutoMovieArchetypeBarbell.Dimension;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  type Site = IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<AutoMovieArchetypeBarbell.Affordance>, Dimension
  >;
  type Anchor = IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, Dimension>;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const between = quantity<Dimension>("between");
  const sleeveRadius = scaled(0.5, quantity<Dimension>("sleeve"));
  /** From the bar's middle to the face its discs sit against. */
  const face = sum(scaled(0.5, between), quantity<Dimension>("shoulder"));
  const sides = [
    {
      name: "left",
      site: "gripLeft",
      sleeve: "sleeveLeft",
      spin: "spinLeft",
      end: "endLeft",
      side: 1,
    },
    {
      name: "right",
      site: "gripRight",
      sleeve: "sleeveRight",
      spin: "spinRight",
      end: "endRight",
      side: -1,
    },
  ] as const;
  const edge = (side: number, end: number): Anchor => ({
    part: null,
    offset: { x: { operator: "*", left: side * 0.5, right: grip } },
    reach: { x: { operator: "*", left: side * end * 0.5, right: hand } },
  });
  const pieces: Part[] = [
    {
      id: "shaft-middle", color: "#b8bcc2",
      shape: { type: "strut", radius, from: edge(-1, -1), to: edge(1, -1) },
    },
    ...sides.flatMap(({ name, side }): Part[] => [
      {
        id: `shaft-grip-${name}`, color: "#b8bcc2",
        shape: { type: "strut", radius, from: edge(side, -1), to: edge(side, 1) },
      },
      {
        id: `shaft-end-${name}`, color: "#b8bcc2",
        shape: {
          type: "strut", radius, from: edge(side, 1), vanish: true,
          to: { part: null, offset: { x: scaled(side * 0.5, between) } },
        },
      },
      {
        id: `sleeve-${name}`, color: "#b8bcc2",
        shape: {
          type: "strut", radius: sleeveRadius,
          from: { part: null, offset: { x: scaled(side * 0.5, between) } },
          to: { part: null, offset: { x: { operator: "*", left: side * 0.5, right: length } } },
        },
      },
    ]),
  ];
  const rim = {
    inner: sleeveRadius,
    outer: { operator: "*", left: 0.5, right: disc },
  } as const;
  const loaded = params.load === 0 ? [] : sides;
  /** From the bar's middle to the outer face of what is on a sleeve. */
  const seat = params.load === 0 ? face : sum(face, stack);
  return {
    type: "model", location: params.location, id: params.id ?? "barbell",
    name: BARBELL_NAMES[params.kind],
    draw,
    parts: [
      ...pieces,
      ...loaded.map(({ name }): Part => ({
        id: `discs-${name}`, color: "#2c2f33", mass: load,
        shape: {
          type: "tube",
          stations: [{ ...rim, y: 0 }, { ...rim, y: stack }],
        },
      })),
    ],
    connections: loaded.map(({ name, side }) => ({
      parent: {
        part: null, offset: { x: scaled(side, face) },
        turn: { z: -90 * side },
      },
      child: { part: `discs-${name}`, align: { y: "min" as const } },
    })),
    joints: sides.map(({ name, spin, side }) => ({
      id: spin, kind: "crank" as const,
      at: {
        part: null,
        offset: { x: scaled(side * 0.5, between) },
        facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      radius: sleeveRadius,
      strength: FREE_AXLE,
      carries: [`sleeve-${name}`, ...(params.load === 0 ? [] : [`discs-${name}`])],
      rides: null,
    })),
    sites: touching(sides.flatMap(({ site, sleeve, spin, end, side }): Site[] => [
      {
        id: site, kind: "handle", symmetry: "round",
        at: {
          part: null,
          offset: { x: { operator: "*", left: 0.5 * side, right: grip } },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power", aperture: diameter, length: hand,
      },
      {
        id: sleeve, kind: "socket",
        at: {
          part: null,
          offset: { x: { operator: "*", left: side, right: seat } },
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: -side } },
        },
        radius: sleeveRadius,
        rides: spin,
      },
      {
        id: end, kind: "socket",
        at: {
          part: null,
          offset: { x: { operator: "*", left: side * 0.5, right: length } },
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: -side } },
        },
        radius: sleeveRadius,
        rides: null,
      },
    ])),
    relations: sides.flatMap(({ name, sleeve }) => [
      // A hand's piece of the shaft ends before the sleeve, and a stack on it.
      { type: "apart" as const, things: [`shaft-grip-${name}`], from: [`sleeve-${name}`] },
      { type: "inside" as const, things: [{ site: sleeve }], of: `sleeve-${name}` },
    ]),
    physics: { shares: [{ parts: pieces.map(({ id }) => id), mass }], material: "steel" },
  };
}
