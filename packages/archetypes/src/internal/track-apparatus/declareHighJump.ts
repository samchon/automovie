import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelRelation,
} from "@automovie/interface";

import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { TRACK_COLORS } from "./TRACK_COLORS";
import { declarePoleVaultBox } from "./declarePoleVaultBox";

type Dimension = AutoMovieArchetypeHighJump.Dimension;
type Affordance = AutoMovieArchetypeHighJump.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const HANDS = [
  { name: "left", side: 1 },
  { name: "right", side: -1 },
] as const;

/**
 * Two uprights on feet and a loose crossbar with flat end pieces. Either the
 * uprights hold a flat support under each end, or they stand clear of them and
 * reach in with arms to pegs. A box may be sunk in the runway before them.
 *
 * The bar is a piece of its own: it lies on its supports and leaves when it is
 * knocked off.
 *
 * @reference [World Athletics Competition and Technical Rules (2020)](https://athletics.lv/file/download/61151):
 *   Technical Rules 26.7, 27.6, 27.8 and 28.10 with their figures.
 *
 * @param draw The sizes.
 * @param params The materials and what knocks the bar off.
 * @param apparatus What the bar lies on, whether there is a box, and the least gap
 *   that the bar's ends keep from the uprights.
 */
export function declareHighJump(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeHighJump.IParams,
  apparatus: {
    readonly name: string;
    readonly holds: AutoMovieArchetypeHighJump.Holds;
    readonly box: boolean;
    readonly clear: number;
  },
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...TRACK_COLORS.highJump, ...params.colors };
  const pegs: boolean = apparatus.holds === "pegs";
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const height = quantity<Dimension>("height");
  const upright = quantity<Dimension>("uprightDiameter");
  const baseHeight = quantity<Dimension>("baseHeight");
  const endLength = quantity<Dimension>("endLength");
  const endHalf = scaled(0.5, quantity<Dimension>("endWidth"));
  const span = scaled(0.5, quantity<Dimension>("span"));
  const z = quantity<Dimension>("setback");
  // An end piece is flat at the middle of the bar, and lies on that face.
  const flat = difference(height, scaled(0.5, diameter));
  // The span lies between the uprights, or between the pegs, whose uprights stand
  // further out.
  const standing = sum(
    pegs ? scaled(0.5, quantity<Dimension>("uprightSpan")) : span,
    scaled(0.5, upright),
  );
  const peg = scaled(0.5, pegs ? quantity<Dimension>("pegDiameter") : 0);
  const arm = scaled(0.5, pegs ? quantity<Dimension>("armDiameter") : 0);
  // The peg's backing stands behind the bar, its face against the end piece.
  const behind = difference(difference(z, endHalf), peg);
  const post = pegs ? behind : z;
  const pegged = sum(span, peg);
  const box = apparatus.box ? declarePoleVaultBox(colors.box) : undefined;
  const bar = ["crossbar", "barEnd-left", "barEnd-right"] as const;
  const held = pegs
    ? HANDS.flatMap(({ name }) => [`peg-${name}`, `backing-${name}`])
    : HANDS.map(({ name }) => `support-${name}`);
  const relations: Node<IAutoMovieModelRelation<Affordance>>[] = [
    {
      type: "apart",
      things: bar,
      from: HANDS.map(({ name }) => `upright-${name}`),
      distance: apparatus.clear,
    },
    { type: "apart", things: bar, from: held },
    {
      type: "apart",
      things: [...bar, ...held, ...(pegs ? HANDS.map(({ name }) => `arm-${name}`) : [])],
      from: HANDS.map(({ name }) => `base-${name}`),
    },
    { type: "above", things: bar },
    // The round part lies between the end pieces.
    { type: "apart", things: ["barEnd-left"], from: ["barEnd-right"] },
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "highJump",
    name: apparatus.name,
    draw,
    parts: [
      ...HANDS.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => [
        {
          id: `base-${name}`,
          color: colors.upright,
          density: params.uprightDensity,
          shape: {
            type: "box",
            width: quantity<Dimension>("baseWidth"),
            height: baseHeight,
            depth: quantity<Dimension>("baseLength"),
          },
        },
        {
          id: `upright-${name}`,
          color: colors.upright,
          density: params.uprightDensity,
          shape: {
            type: "strut",
            radius: scaled(0.5, upright),
            from: { part: null, offset: { x: scaled(side, standing), y: baseHeight, z: post } },
            to: {
              part: null,
              offset: {
                x: scaled(side, standing),
                y: sum(height, quantity<Dimension>("above")),
                z: post,
              },
            },
          },
        },
        ...(pegs
          ? ([
              {
                id: `arm-${name}`,
                color: colors.upright,
                shape: {
                  type: "strut",
                  radius: arm,
                  from: { part: null, offset: { x: scaled(side, standing), y: difference(flat, arm), z: post } },
                  to: { part: null, offset: { x: scaled(side, span), y: difference(flat, arm), z: post } },
                },
              },
              {
                id: `peg-${name}`,
                color: colors.upright,
                shape: {
                  type: "strut",
                  radius: peg,
                  from: { part: null, offset: { x: scaled(side, pegged), y: difference(flat, peg), z: behind } },
                  to: {
                    part: null,
                    offset: {
                      x: scaled(side, pegged),
                      y: difference(flat, peg),
                      z: sum(difference(z, endHalf), quantity<Dimension>("pegLength")),
                    },
                  },
                },
              },
              {
                id: `backing-${name}`,
                color: colors.upright,
                shape: {
                  type: "strut",
                  radius: peg,
                  from: { part: null, offset: { x: scaled(side, pegged), y: flat, z: behind } },
                  to: {
                    part: null,
                    offset: {
                      x: scaled(side, pegged),
                      y: sum(flat, quantity<Dimension>("pegBacking")),
                      z: behind,
                    },
                  },
                },
              },
            ] satisfies Node<IAutoMovieModelElement>[])
          : ([
              {
                id: `support-${name}`,
                color: colors.upright,
                shape: {
                  type: "box",
                  width: quantity<Dimension>("supportLength"),
                  height: quantity<Dimension>("supportThickness"),
                  depth: quantity<Dimension>("supportWidth"),
                },
              },
            ] satisfies Node<IAutoMovieModelElement>[])),
        {
          id: `barEnd-${name}`,
          color: colors.end,
          density: params.barDensity,
          shape: {
            type: "extrusion",
            outer: [
              {
                center: { x: 0, y: 0 },
                radii: { x: endHalf, y: endHalf },
                from: 0,
                to: 180,
              },
            ],
            depth: endLength,
          },
        },
      ]),
      {
        id: "crossbar",
        color: colors.bar,
        density: params.barDensity,
        shape: {
          type: "strut",
          radius: scaled(0.5, diameter),
          from: { part: null, offset: { x: difference(endLength, scaled(0.5, length)), y: flat, z } },
          to: { part: null, offset: { x: difference(scaled(0.5, length), endLength), y: flat, z } },
        },
      },
      ...(box?.parts ?? []),
    ],
    // An arm runs from its upright's axis through its peg.
    fits: pegs
      ? HANDS.flatMap(({ name }) => [
          { parts: [`upright-${name}`, `arm-${name}`], depth: scaled(0.5, upright) },
          { parts: [`arm-${name}`, `peg-${name}`, `backing-${name}`], depth: { operator: "max" as const, left: peg, right: arm } },
        ])
      : [],
    connections: HANDS.flatMap((
      { name, side },
    ): Node<IAutoMovieModelConnection>[] => [
      {
        parent: { part: null, offset: { x: scaled(side, standing), z: post } },
        child: { part: `base-${name}`, align: { y: "min" } },
      },
      ...(pegs
        ? []
        : [
            {
              parent: {
                part: null,
                offset: {
                  x: scaled(side, difference(span, scaled(0.5, quantity<Dimension>("supportLength")))),
                  y: flat,
                  z,
                },
              },
              child: { part: `support-${name}`, align: { y: "max" as const } },
            },
          ]),
      {
        parent: {
          part: null,
          offset: {
            x: scaled(scaled<Dimension>(side, 0.5), difference(length, endLength)),
            y: flat,
            z,
          },
          turn: { y: 90 },
        },
        child: { part: `barEnd-${name}`, align: { y: "min" } },
      },
    ]),
    relations,
    fragments: [{ id: "barOff", parts: bar, sites: ["bar"] }],
    sites: touching([
      {
        id: "bar",
        symmetry: "round",
        at: {
          part: "crossbar",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        aperture: diameter,
        length,
      },
      ...(box?.sites ?? []),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
      ...(params.dislodge === undefined ? {} : { outcome: { fracture: params.dislodge } }),
    },
  };
}
