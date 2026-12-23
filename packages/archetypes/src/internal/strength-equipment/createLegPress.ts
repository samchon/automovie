import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLegPress } from "../../models/gym/AutoMovieArchetypeLegPress";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { LEG_PRESS_UNITS } from "./LEG_PRESS_UNITS";

type Affordance = AutoMovieArchetypeLegPress.Affordance;
type Dimension = AutoMovieArchetypeLegPress.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * A sled on two sloped rails before a seat, with a plate for the feet and a peg
 * for discs at either side.
 *
 * The rails rise away from the sitter. The sled's plate stands square to them.
 */
export function createLegPress(
  params: AutoMovieArchetypeLegPress.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const STEEL = "#3a3d42";
  const PAD = "#1f2124";
  const q = quantity<Dimension>;
  const { seat, back, plate, pegs, holds, discs } = params;
  const loaded = discs !== undefined;
  const tube = q("tube");
  const half = scaled(0.5, tube);
  const section = { width: tube, depth: tube } as const;
  const under = difference(q("seatHeight"), q("seatThickness"));
  const middle = scaled(-0.5, q("seatDepth"));
  const halfPlate = scaled(0.5, q("plateWidth"));
  const seated = loaded ? sum(halfPlate, q("stack")) : halfPlate;
  const sides = [
    { name: "left", side: 1, foot: "leftFoot", hold: "leftHold", peg: "pegLeft", edge: "min" },
    { name: "right", side: -1, foot: "rightFoot", hold: "rightHold", peg: "pegRight", edge: "max" },
  ] as const;
  /** A place over a rail, `up` square to it and `along` from its low end. */
  const railed = (x: Length, up: Length, along: Length): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x, y: q("low"), z: q("ahead") },
    turn: { x: scaled(-1, q("incline")) },
    reach: { y: up, z: along },
  });
  /** Straight down from a place to the middle of the beams on the floor. */
  const grounded = (from: Node<IAutoMovieModelAnchor>): Node<IAutoMovieModelAnchor> => ({
    part: null,
    cast: { from, toward: { x: 0, y: -1, z: 0 }, stop: { plane: { part: null, offset: { y: half } } } },
  });
  const beam = (
    id: string, from: Node<IAutoMovieModelAnchor>, to: Node<IAutoMovieModelAnchor>,
  ): Node<IAutoMovieModelElement> => ({ id, color: STEEL, shape: { type: "strut", section, from, to } });
  const at = (x: Length, y: Length, z: Length): Node<IAutoMovieModelAnchor> => ({ part: null, offset: { x, y, z } });
  const gauge = scaled(0.5, q("gauge"));
  const rear = grounded({ part: "back-pad", align: { z: "min" } });
  const behind = sum(q("start"), q("plateThickness"));

  const sled: Node<IAutoMovieModelElement>[] = [
    {
      id: "foot-plate", color: "#55595f", surface: "steel",
      shape: { type: "box", width: q("plateWidth"), height: q("plateHeight"), depth: q("plateThickness") },
    },
    ...sides.map(({ name, side }) => beam(
      `runner-${name}`,
      railed(scaled(side, gauge), tube, behind),
      railed(scaled(side, gauge), tube, sum(q("start"), q("carriage"))),
    )),
    {
      id: "pegs", color: "#b8bcc2",
      shape: {
        type: "strut", radius: scaled(0.5, q("peg")),
        from: railed(
          scaled(-1, sum(halfPlate, q("pegLength"))), sum(half, q("pegRise")), sum(behind, scaled(0.5, q("peg"))),
        ),
        to: railed(
          sum(halfPlate, q("pegLength")), sum(half, q("pegRise")), sum(behind, scaled(0.5, q("peg"))),
        ),
      },
    },
  ];
  const stacks = loaded
    ? sides.map(({ name }): Node<IAutoMovieModelElement> => {
        const wall = { inner: scaled(0.5, q("peg")), outer: scaled(0.5, q("disc")) };
        return {
          id: `discs-${name}`, color: "#2c2f33", mass: q("load"),
          shape: { type: "tube", segments: 32, stations: [{ ...wall, y: 0 }, { ...wall, y: q("stack") }] },
        };
      })
    : [];

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "legPress",
    name: "leg press",
    draw: {
      family: "legPress",
      units: LEG_PRESS_UNITS,
      seed,
      fixed: {
        incline: params.incline, rail: params.rail, gauge: params.gauge, low: params.low, ahead: params.ahead,
        start: params.start, travel: params.travel, tube: params.tube, mass: params.mass, sledMass: params.sledMass,
        seatHeight: seat.height, seatWidth: seat.width, seatDepth: seat.depth, seatThickness: seat.thickness,
        backLength: back.length, backThickness: back.thickness, lean: back.lean,
        plateWidth: plate.width, plateHeight: plate.height, plateThickness: plate.thickness,
        carriage: params.carriage, pegLength: pegs.length, peg: pegs.diameter, pegRise: pegs.rise,
        load: discs?.load, stack: discs?.stack, disc: discs?.disc,
        holdSpacing: holds.spacing, holdHeight: holds.height, holdLength: holds.length, hold: holds.diameter,
      },
      limits: {
        ...authoredLimits<Dimension>(LEG_PRESS_UNITS, {
          rail: "The sled runs on rails.",
          gauge: "The rails stand apart.",
          low: "The rails start over the floor.",
          ahead: "The rails start before the seat.",
          start: "The sled rests over the rails' low end.",
          travel: "The sled is pressed up.",
          tube: "The frame is of square tube.",
          mass: "The machine is weighed.",
          sledMass: "The empty sled is weighed.",
          seatHeight: "The seat is over the floor.",
          seatWidth: "The seat bears a body.",
          seatDepth: "The seat bears a body.",
          seatThickness: "The seat is padded.",
          backLength: "The back bears a body.",
          backThickness: "The back is padded.",
          plateWidth: "Two feet stand on the plate.",
          plateHeight: "Two feet stand on the plate.",
          plateThickness: "The plate is of metal.",
          carriage: "The sled runs on a carriage.",
          pegLength: "A disc goes on a peg.",
          peg: "A peg is round.",
          pegRise: "The discs clear the rails.",
          holdSpacing: "The hands hold beside the seat.",
          holdHeight: "The hands hold over the floor.",
          holdLength: "A hand closes on the handle.",
          hold: "A hand closes round the handle.",
          ...(loaded ? { load: "The discs are weighed.", stack: "The discs have a thickness." } : {}),
        }),
        incline: {
          required: true, minimum: 0, maximum: 90, unit: "degrees", source: "Angle of the rails above level.",
        },
        lean: {
          required: true, minimum: 0, maximum: 90, open: "maximum", unit: "degrees",
          source: "Angle of the back from upright.",
        },
        ...(loaded
          ? {
              disc: {
                ...authoredLimit<Dimension>("m", "A disc goes round its peg."),
                minimum: "peg" as const,
              },
            }
          : {}),
      },
      laws: { backRise: { type: "projection", length: "backLength", angle: "lean" } },
      constraints: [
        { terms: { start: 1, carriage: 1, travel: 1, rail: -1 }, maximum: 0, reason: "The sled stays on its rails at the top." },
        { terms: { plateThickness: 1, peg: 1, carriage: -1 }, maximum: 0, reason: "The carriage reaches past the pegs." },
        { terms: { gauge: 1, tube: 1, plateWidth: -1 }, maximum: 0, reason: "The plate stands on both rails." },
        { terms: { pegRise: 1, peg: 0.5, plateHeight: -1 }, maximum: 0, reason: "The pegs are fixed to the plate." },
        { terms: { seatThickness: 1, tube: 2, seatHeight: -1 }, maximum: 0, reason: "The seat stands over its beams." },
        { terms: { seatWidth: 1, tube: 1, holdSpacing: -1 }, maximum: 0, reason: "The handles stand beside the seat." },
        { terms: { tube: 1, low: -1 }, maximum: 0, reason: "The rails start over the beams on the floor." },
        { terms: { sledMass: 1, mass: -1 }, maximum: 0, reason: "The machine weighs more than its sled." },
        ...(loaded
          ? [
              { terms: { stack: 1, pegLength: -1 }, maximum: 0, reason: "Each stack fits on its peg." },
              { terms: { disc: 0.5, pegRise: -1 }, maximum: 0, reason: "The discs clear the rails." },
            ]
          : []),
      ],
    },
    parts: [
      { id: "seat", color: PAD, shape: { type: "box", width: q("seatWidth"), height: q("seatThickness"), depth: q("seatDepth") } },
      { id: "back-pad", color: PAD, shape: { type: "box", width: q("seatWidth"), height: q("backLength"), depth: q("backThickness") } },
      beam("spine", rear, at(0, half, q("ahead"))),
      beam("cross-front", at(scaled(-1, gauge), half, q("ahead")), at(gauge, half, q("ahead"))),
      beam("seat-post", at(0, half, middle), at(0, under, middle)),
      beam("back-post", rear, { part: "back-pad", align: { z: "min" } }),
      ...sides.flatMap(({ name, side }) => {
        const x = scaled(side, gauge);
        const top = railed(x, 0, q("rail"));
        return [
          beam(`rail-${name}`, railed(x, 0, 0), top),
          beam(`leg-front-${name}`, at(x, 0, q("ahead")), railed(x, 0, 0)),
          beam(`leg-rear-${name}`, grounded(top), top),
          beam(`skid-${name}`, at(x, half, q("ahead")), grounded(top)),
        ];
      }),
      beam("hold-bar", at(scaled(-0.5, q("holdSpacing")), difference(under, half), middle), at(scaled(0.5, q("holdSpacing")), difference(under, half), middle)),
      ...sides.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => {
        const x = scaled(side * 0.5, q("holdSpacing"));
        const radius = scaled(0.5, q("hold"));
        return [
          {
            id: `hold-post-${name}`, color: STEEL,
            shape: { type: "strut", radius, from: at(x, difference(under, half), middle), to: at(x, q("holdHeight"), middle) },
          },
          {
            id: `hold-${name}`, color: PAD, surface: "rubber",
            shape: {
              type: "strut", radius,
              from: at(x, q("holdHeight"), difference(middle, scaled(0.5, q("holdLength")))),
              to: at(x, q("holdHeight"), sum(middle, scaled(0.5, q("holdLength")))),
            },
          },
        ];
      }),
      ...sled,
      ...stacks,
    ],
    connections: [
      { parent: { part: null, offset: { y: q("seatHeight") } }, child: { part: "seat", align: { y: "max", z: "max" } } },
      {
        parent: { part: null, offset: { y: q("seatHeight"), z: scaled(-1, q("seatDepth")) }, turn: { x: scaled(-1, q("lean")) } },
        child: { part: "back-pad", align: { y: "min", z: "max" } },
      },
      { parent: railed(0, half, q("start")), child: { part: "foot-plate", align: { y: "min", z: "min" } } },
      ...(loaded
        ? sides.map(({ name, side, edge }): Node<IAutoMovieModelConnection> => ({
            // The pegs' own +Y runs toward +X.
            parent: { part: "pegs", offset: { y: scaled(side, halfPlate) } },
            child: { part: `discs-${name}`, align: { y: edge } },
          }))
        : []),
    ],
    joints: [
      {
        id: "press", kind: "slider",
        at: {
          part: "foot-plate", align: { z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: q("travel"),
        carries: [...sled, ...stacks].map(({ id }) => id),
        rides: null,
      },
    ],
    sites: [
      {
        id: "seat", kind: "seat", at: { part: "seat", align: { y: "max", z: "max" } },
        width: q("seatWidth"), depth: q("seatDepth"), back: q("backRise"), workingSeat: true,
        footrests: { left: "leftFoot", right: "rightFoot" },
        handholds: { left: "leftHold", right: "rightHold" },
      },
      {
        id: "backRest", kind: "surface",
        at: { part: "back-pad", align: { z: "max" }, facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } } },
        width: q("seatWidth"), depth: q("backLength"),
      },
      ...sides.flatMap(({ name, side, foot, hold, peg }): Node<IAutoMovieModelSite<Affordance>>[] => [
        {
          id: foot, kind: "surface",
          at: {
            part: "foot-plate", align: { z: "min" }, offset: { x: scaled(side * 0.25, q("plateWidth")) },
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
          },
          width: halfPlate, depth: q("plateHeight"), rides: "press",
        },
        {
          id: hold, kind: "handle", symmetry: "round",
          at: { part: `hold-${name}`, axes: "model", facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } } },
          grip: "power", aperture: q("hold"), length: q("holdLength"),
        },
        {
          id: peg, kind: "socket", rides: "press",
          at: {
            part: "pegs", offset: { y: scaled(side, seated) },
            facing: { out: { x: 0, y: side, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          radius: scaled(0.5, q("peg")),
        },
      ]),
    ],
    physics: {
      mass: loaded ? sum(q("mass"), scaled(2, q("load"))) : q("mass"),
      shares: [{ parts: sled.map(({ id }) => id), mass: q("sledMass") }],
      material: "composite",
      acoustic: "metal",
    },
  };
}
