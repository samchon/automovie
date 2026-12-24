import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { KAYAK_PAINT } from "./KAYAK_PAINT";
import { KAYAK_POLYMER } from "./KAYAK_POLYMER";
import { declareHullWall } from "./declareHullWall";
import { drawKayak } from "./drawKayak";

type Affordance = AutoMovieArchetypeKayak.Affordance;
type Dimension = AutoMovieArchetypeKayak.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/** Radius of a footbrace's rail and of the arm its plate hangs on, metres. */
const RAIL: number = 0.01;

/** How far a rail runs past the plate's way at either end, metres. */
const SPARE: number = 0.05;

/** A sit-inside kayak with an open cockpit and footbraces that slide on rails. */
export function createKayakArchetype(
  params: AutoMovieArchetypeKayak.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  const beam: Expr = own("beam");
  const wall: Expr = own("wall");
  const bottom: Expr = scaled(-1, own("draft"));
  const rim: Expr = difference(own("depth"), own("draft"));
  const end = (share: number): Expr => scaled(0.5 * share, own("length"));
  const middle = (share: number): Expr => scaled(0.5 * share, own("cockpitLength"));
  const opening: Expr = scaled(0.5, own("cockpitWidth"));
  // Station, half-width, keel and the cockpit's half-width there.
  const stations: readonly (readonly [Expr, Expr, Expr, Expr])[] = [
    [end(-1), 0.008, difference(rim, 0.06), 0],
    [end(-0.7), scaled(0.31, beam), scaled(0.68, bottom), 0],
    [middle(-1), scaled(0.46, beam), bottom, 0],
    [middle(-0.78), scaled(0.5, beam), bottom, opening],
    [middle(0.78), scaled(0.5, beam), bottom, opening],
    [middle(1), scaled(0.44, beam), bottom, 0],
    [end(0.7), scaled(0.26, beam), scaled(0.59, bottom), 0],
    [end(1), 0.008, difference(rim, 0.05), 0],
  ];
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  const floor: Expr = sum(bottom, wall);
  const footLevel: Expr = sum(bottom, own("footHeight"));
  const boxes = declareBoxes<Dimension>([
    {
      // On the hull's bottom.
      id: "seat-pan",
      size: [own("seatWidth"), difference(own("seatHeight"), wall), own("seatDepth")],
      on: { part: null, offset: { y: floor, z: scaled(-1, own("seatAstern")) } },
      by: { y: "min" },
      color: KAYAK_POLYMER,
    },
    {
      // Its foot is set into the pan's hind edge.
      id: "seat-back",
      size: [scaled(0.84, own("seatWidth")), sum(own("backHeight"), 0.02), 0.064],
      on: {
        part: "seat-pan",
        align: { y: "max" },
        offset: { y: -0.02, z: scaled(-0.45, own("seatDepth")) },
        turn: { x: -9 },
      },
      by: { y: "min" },
      color: KAYAK_POLYMER,
    },
    ...sides.map(
      ([side, sign]): IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension> => ({
        id: `${side}Foot-plate`,
        size: [own("plateWidth"), 0.024, own("plateHeight")],
        on: {
          part: null,
          offset: {
            x: scaled(0.5 * sign, own("footSpacing")),
            y: footLevel,
            z: own("footAhead"),
          },
          turn: { x: scaled(-1, own("plateTilt")) },
        },
        color: KAYAK_POLYMER,
      }),
    ),
  ]);
  // The hull's inner side at the footbraces' level.
  const abreast = (sign: 1 | -1, z: Expr): Anchor => ({
    part: "side",
    cast: {
      from: { part: null, offset: { y: footLevel, z } },
      toward: { x: sign, y: 0, z: 0 },
    },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "kayak",
    name: "sit-inside kayak",
    draw: drawKayak(params, seed),
    parts: [
      declareHullWall<Dimension>(
        "side",
        KAYAK_PAINT,
        stations.map(([z, half, keel]) => {
          const inside: Expr = scaled(0.93, half);
          const chine: Expr = sum(scaled(0.46, keel), scaled(0.46, rim));
          return {
            z,
            outer: [
              [scaled(0.94, half), rim],
              [half, chine],
              [scaled(0.56, half), keel],
            ],
            inner: [
              [scaled(0.94, inside), rim],
              [inside, sum(chine, wall)],
              [scaled(0.56, inside), sum(keel, wall)],
            ],
          };
        }),
      ),
      // Each deck runs from the hull's inner side to the cockpit, level with the
      // rim.
      ...sides.map(
        ([side, sign]): Part => ({
          id: `deck-${side}`,
          shape: {
            type: "loft",
            outer: stations.map(([z, half, , open]) => {
              const outer: Expr = scaled(sign * 0.94 * 0.93, half);
              const edge: Expr = scaled(sign, open);
              const under: Expr = difference(rim, wall);
              return [
                { x: outer, y: rim, z },
                { x: edge, y: rim, z },
                { x: edge, y: under, z },
                { x: outer, y: under, z },
              ];
            }),
          },
          color: KAYAK_PAINT,
        }),
      ),
      {
        id: "coaming",
        shape: {
          type: "path",
          radius: scaled(0.5, own("coaming")),
          closed: true,
          points: [
            { x: 0, y: rim, z: middle(-1) },
            { x: opening, y: rim, z: middle(-0.78) },
            { x: opening, y: rim, z: middle(0.78) },
            { x: 0, y: rim, z: middle(1) },
            { x: scaled(-1, opening), y: rim, z: middle(0.78) },
            { x: scaled(-1, opening), y: rim, z: middle(-0.78) },
          ],
        },
        color: KAYAK_POLYMER,
      },
      ...boxes.parts,
      ...sides.flatMap(([side, sign]): Part[] => [
        {
          // Along the hull's side, from its hind end forward.
          id: `${side}Foot-rail`,
          shape: {
            type: "strut",
            radius: RAIL,
            from: abreast(sign, difference(own("footAhead"), sum(own("footTravel"), SPARE))),
            to: abreast(sign, sum(own("footAhead"), sum(own("footTravel"), SPARE))),
          },
          color: KAYAK_POLYMER,
        },
        {
          // From the plate out to the rail.
          id: `${side}Foot-arm`,
          shape: {
            type: "strut",
            radius: RAIL,
            from: { part: `${side}Foot-plate` },
            to: {
              part: `${side}Foot-rail`,
              cast: {
                from: { part: `${side}Foot-plate` },
                toward: { x: sign, y: 0, z: 0 },
              },
            },
          },
          color: KAYAK_POLYMER,
        },
      ]),
    ],
    connections: boxes.connections,
    joints: sides.map(
      ([side]): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Affordance>, Dimension> => ({
        id: `${side}FootSlide`,
        kind: "slider",
        at: {
          part: `${side}Foot-rail`,
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        reverse: own("footTravel"),
        travel: own("footTravel"),
        carries: [`${side}Foot-plate`, `${side}Foot-arm`],
      }),
    ),
    relations: [
      {
        type: "apart",
        things: sides.map(([side]) => `${side}Foot-plate`),
        from: ["side", "deck-left", "deck-right", "seat-pan"],
      },
      {
        type: "apart",
        things: ["seat-back"],
        from: ["side", "deck-left", "deck-right"],
      },
    ],
    sites: touching([
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat-pan", align: { y: "max", z: "max" } },
        width: own("seatWidth"),
        depth: own("seatDepth"),
        footrests: { left: "leftFoot", right: "rightFoot" },
      },
      ...sides.map(
        ([side]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id: `${side}Foot`,
          kind: "surface",
          at: {
            part: `${side}Foot-plate`,
            align: { y: "max" },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          width: own("plateHeight"),
          depth: own("plateWidth"),
        }),
      ),
    ]),
    physics: { mass: own("mass"), material: "composite", acoustic: "plastic" },
  };
}
