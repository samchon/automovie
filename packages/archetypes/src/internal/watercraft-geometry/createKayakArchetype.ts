import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { BOAT_DRESS } from "../vehicle-detail/BOAT_DRESS";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { IHullSection } from "./IHullSection";
import { KAYAK_BUILD } from "./KAYAK_BUILD";
import { KAYAK_COLORS } from "./KAYAK_COLORS";
import { around } from "./around";
import { declareHullWall } from "./declareHullWall";
import { drawKayak } from "./drawKayak";
import { smoothHull } from "./smoothHull";

/** A sit-inside kayak with an open cockpit and footbraces that slide on rails. */
export function createKayakArchetype(
  { detail, ...params }: AutoMovieArchetypeKayak.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...KAYAK_COLORS, ...params.colors };
  const form = { ...KAYAK_BUILD, ...params.build };
  const { aft, back, bow, brace, cockpit, fore, section, stern } = form;
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  const beam: Expr = own("beam");
  const wall: Expr = own("wall");
  const bottom: Expr = scaled(-1, own("draft"));
  const rim: Expr = difference(own("depth"), own("draft"));
  const end = (share: Expr): Expr => scaled(scaled<Dimension>(0.5, share), own("length"));
  const middle = (share: Expr): Expr => scaled(
    scaled<Dimension>(0.5, share),
    own("cockpitLength"),
  );
  const opening: Expr = scaled(0.5, own("cockpitWidth"));
  // Station, half-width, keel and the cockpit's half-width there.
  const stations: readonly (readonly [Expr, Expr, Expr, Expr])[] = [
    [end(-1), stern.half, difference(rim, stern.high), 0],
    [end(scaled<never>(-1, aft.along)), scaled(aft.half, beam), scaled(aft.keel, bottom), 0],
    [middle(-1), scaled(cockpit.aft, beam), bottom, 0],
    [middle(scaled<never>(-1, cockpit.straight)), scaled(0.5, beam), bottom, opening],
    [middle(cockpit.straight), scaled(0.5, beam), bottom, opening],
    [middle(1), scaled(cockpit.fore, beam), bottom, 0],
    [end(fore.along), scaled(fore.half, beam), scaled(fore.keel, bottom), 0],
    [end(1), bow.half, difference(rim, bow.high), 0],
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
      color: colors.fittings,
    },
    {
      // Its foot is set into the pan's hind edge.
      id: "seat-back",
      size: [scaled(back.wide, own("seatWidth")), sum(own("backHeight"), back.sunk), back.thick],
      on: {
        part: "seat-pan",
        align: { y: "max" },
        offset: { y: scaled<never>(-1, back.sunk), z: scaled(scaled<never>(-1, back.behind), own("seatDepth")) },
        turn: { x: scaled<never>(-1, back.recline) },
      },
      by: { y: "min" },
      color: colors.fittings,
    },
    ...sides.map(
      ([side, sign]): IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension> => ({
        id: `${side}Foot-plate`,
        size: [own("plateWidth"), brace.thick, own("plateHeight")],
        on: {
          part: null,
          offset: {
            x: scaled(scaled<never>(0.5, sign), own("footSpacing")),
            y: footLevel,
            z: own("footAhead"),
          },
          turn: { x: scaled(-1, own("plateTilt")) },
        },
        color: colors.fittings,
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
  const sections = stations.map(([z, half, keel]): HullSection => {
    const inside: Expr = scaled(section.inner, half);
    const chine: Expr = sum(
      scaled(section.chine, keel),
      scaled(section.chine, rim),
    );
    return {
      z,
      outer: [
        [scaled(section.rim, half), rim],
        [half, chine],
        [scaled(section.flat, half), keel],
      ],
      inner: [
        [scaled(section.rim, inside), rim],
        [inside, sum(chine, wall)],
        [scaled(section.flat, inside), sum(keel, wall)],
      ],
    };
  });
  /** A round hull, and decks that rise to a ridge before and behind the cockpit. */
  const drawings = () => [
    {
      part: "side",
      form: smoothHull<Dimension>(
        sections.map(({ z, outer }) => around<Dimension>(z, outer)),
        sections.map(({ z, inner }) => around<Dimension>(z, inner)),
        2,
      ),
    },
    ...sides.map(([side, sign]) => ({
      part: `deck-${side}`,
      form: AutoMovieArchetypeSketch.loft<Dimension>(
        stations.map(([z, half, , open], station) => {
          const outer: Expr = scaled(scaled<never>(scaled<never>(sign, section.rim), section.inner), half);
          const edge: Expr = scaled(sign, open);
          const under: Expr = difference(rim, wall);
          const ridge: Expr = sum(rim, RIDGE[station]!);
          return AutoMovieArchetypeSketch.section<Dimension>(z, ([
            [rim, outer], [ridge, edge], [difference(ridge, wall), edge], [under, outer],
          ] as const).map((point) => ({ point, corner: true })));
        }),
        { type: "straight", origin: { x: 0, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 }, v: { x: 1, y: 0, z: 0 } },
      ),
    })),
  ];
  return dressModel<Affordance, Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "kayak",
    name: "sit-inside kayak",
    draw: drawKayak(params, form, seed),
    parts: [
      declareHullWall<Dimension>("side", colors.hull, sections),
      // Each deck runs from the hull's inner side to the cockpit, level with the
      // rim.
      ...sides.map(
        ([side, sign]): Part => ({
          id: `deck-${side}`,
          shape: {
            type: "loft",
            outer: stations.map(([z, half, , open]) => {
              const outer: Expr = scaled(scaled<never>(scaled<never>(sign, section.rim), section.inner), half);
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
          color: colors.hull,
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
            { x: opening, y: rim, z: middle(scaled<never>(-1, cockpit.straight)) },
            { x: opening, y: rim, z: middle(cockpit.straight) },
            { x: 0, y: rim, z: middle(1) },
            { x: scaled(-1, opening), y: rim, z: middle(cockpit.straight) },
            { x: scaled(-1, opening), y: rim, z: middle(scaled<never>(-1, cockpit.straight)) },
          ],
        },
        color: colors.fittings,
      },
      ...boxes.parts,
      ...sides.flatMap(([side, sign]): Part[] => [
        {
          // Along the hull's side, from its hind end forward.
          id: `${side}Foot-rail`,
          shape: {
            type: "strut",
            radius: scaled<never>(0.5, brace.rail),
            from: abreast(sign, difference(own("footAhead"), sum(own("footTravel"), brace.spare))),
            to: abreast(sign, sum(own("footAhead"), sum(own("footTravel"), brace.spare))),
          },
          color: colors.fittings,
        },
        {
          // From the plate out to the rail.
          id: `${side}Foot-arm`,
          shape: {
            type: "strut",
            radius: scaled<never>(0.5, brace.rail),
            from: { part: `${side}Foot-plate` },
            to: {
              part: `${side}Foot-rail`,
              cast: {
                from: { part: `${side}Foot-plate` },
                toward: { x: sign, y: 0, z: 0 },
              },
            },
          },
          color: colors.fittings,
        },
      ]),
    ],
    fits: [
      { parts: ["seat-pan", "seat-back"], depth: back.sunk },
      {
        parts: ["coaming", "deck-left", "deck-right"],
        depth: scaled(0.5, own("coaming")),
      },
      ...sides.flatMap(([side]) => [
        { parts: ["side", `${side}Foot-rail`], depth: scaled<never>(0.5, brace.rail) },
        {
          parts: [`${side}Foot-arm`, `${side}Foot-plate`, `${side}Foot-rail`],
          depth: larger(scaled<never>(0.5, brace.thick), scaled<never>(0.5, brace.rail)),
        },
      ]),
    ],
    connections: boxes.connections,
    rig: { symmetries: sidesAlike([["leftFoot", "rightFoot"], ["leftFootSlide", "rightFootSlide"]]) },
    joints: sides.map(
      (
        [side],
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Affordance>, Dimension> => ({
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
      sitting({
        id: "seat",
        at: { part: "seat-pan", align: { y: "max", z: "max" } },
        width: own("seatWidth"),
        depth: own("seatDepth"),
      }),
      ...sides.map(
        ([side]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id: `${side}Foot`,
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
  }, detail, BOAT_DRESS.kayak, drawings);
}

/** How far the decks' middle stands over the rim at each station, metres. A design choice. */
const RIDGE = [0, 0.035, 0, 0, 0, 0, 0.045, 0] as const;

type HullSection = IAutoMovieModelDeclaration.IBind<IHullSection, Dimension>;
type Affordance = AutoMovieArchetypeKayak.Affordance;
type Dimension = AutoMovieArchetypeKayak.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
