import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLegPress } from "../../models/gym/AutoMovieArchetypeLegPress";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { LEG_PRESS_UNITS } from "./LEG_PRESS_UNITS";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";
import { declareMachineSeat } from "./declareMachineSeat";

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
  const colors = { ...STRENGTH_COLORS.legPress, ...params.colors };
  const q = quantity<Dimension>;
  const { seat, back, plate, pegs, holds, discs } = params;
  const loaded = discs !== undefined;
  const tube = q("tube");
  const half = scaled(0.5, tube);
  const section = { width: tube, depth: tube } as const;
  const form = declareMachineSeat({ back: true, holds: true }, colors);
  const middle = scaled(-0.5, q("seatDepth"));
  const halfPlate = scaled(0.5, q("plateWidth"));
  const seated = loaded ? sum(halfPlate, q("stack")) : halfPlate;
  const sides = [
    {
      name: "left",
      side: 1,
      foot: "leftFoot",
      peg: "leftPegMount",
      edge: "min",
    },
    {
      name: "right",
      side: -1,
      foot: "rightFoot",
      peg: "rightPegMount",
      edge: "max",
    },
  ] as const;
  /** A place over a rail, `up` square to it and `along` from its low end. */
  const railed = (
    x: Length,
    up: Length,
    along: Length,
  ): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x, y: q("low"), z: q("ahead") },
    turn: { x: scaled(-1, q("incline")) },
    reach: { y: up, z: along },
  });
  /** Straight down from a place to the middle of the beams on the floor. */
  const grounded = (
    from: Node<IAutoMovieModelAnchor>,
  ): Node<IAutoMovieModelAnchor> => ({
    part: null,
    cast: {
      from,
      toward: { x: 0, y: -1, z: 0 },
      stop: { plane: { part: null, offset: { y: half } } },
    },
  });
  const beam = (
    id: string, from: Node<IAutoMovieModelAnchor>, to: Node<IAutoMovieModelAnchor>,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color: colors.frame,
    shape: { type: "strut", section, from, to },
  });
  const at = (x: Length, y: Length, z: Length): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x, y, z },
  });
  const gauge = scaled(0.5, q("gauge"));
  const behind = sum(q("start"), q("plateThickness"));

  const sled: Node<IAutoMovieModelElement>[] = [
    {
      id: "foot-plate", color: colors.footPlate, surface: "steel",
      shape: { type: "box", width: q("plateWidth"), height: q("plateHeight"), depth: q("plateThickness") },
    },
    ...sides.map(({ name, side }) => beam(
      `runner-${name}`,
      railed(scaled(side, gauge), tube, behind),
      railed(scaled(side, gauge), tube, sum(q("start"), q("carriage"))),
    )),
    {
      id: "pegs", color: colors.pegs,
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
        const wall = {
          inner: scaled(0.5, q("peg")),
          outer: scaled(0.5, q("disc")),
        };
        return {
          id: `discs-${name}`,
          color: colors.discs,
          mass: q("load"),
          shape: {
            type: "tube",
            stations: [
              { ...wall, y: 0 },
              { ...wall, y: q("stack") },
            ],
          },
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
          pegRise: "The pegs lie over the rails.",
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
      laws: { backRise: projected("backLength", "lean") },
      constraints: [
        { terms: { plateThickness: 1, peg: 1, carriage: -1 }, maximum: 0, reason: "The carriage reaches past the pegs." },
        { terms: { pegRise: 1, peg: 0.5, plateHeight: -1 }, maximum: 0, reason: "The pegs are fixed to the plate." },
        { terms: { sledMass: 1, mass: -1 }, maximum: 0, reason: "The machine weighs more than its sled." },
        ...(loaded
          ? [
              { terms: { stack: 1, pegLength: -1 }, maximum: 0, reason: "Each stack fits on its peg." },
            ]
          : []),
      ],
    },
    parts: [
      ...form.parts,
      beam("spine-front", at(0, half, middle), at(0, half, q("ahead"))),
      beam("cross-front", at(scaled(-1, gauge), half, q("ahead")), at(gauge, half, q("ahead"))),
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
      ...sled,
      ...stacks,
    ],
    fits: [
      ...form.fits,
      // The beams are welded into each other's axes, and the pegs through both runners.
      {
        parts: [
          "seat-post", "spine", "back-post", "spine-front", "cross-front",
          ...sides.flatMap(({ name }) => [`rail-${name}`, `leg-front-${name}`, `leg-rear-${name}`, `skid-${name}`]),
        ],
        depth: half,
      },
      { parts: ["pegs", ...sides.map(({ name }) => `runner-${name}`)], depth: half },
    ],
    connections: [
      ...form.connections,
      { parent: railed(0, half, q("start")), child: { part: "foot-plate", align: { y: "min", z: "min" } } },
      ...(loaded
        ? sides.map(({ name, side, edge }): Node<IAutoMovieModelConnection> => ({
            // The pegs' own +Y runs toward +X.
            parent: { part: "pegs", offset: { y: scaled(side, halfPlate) } },
            child: { part: `discs-${name}`, align: { y: edge } },
          }))
        : []),
    ],
    relations: [
      ...sides.flatMap((
        { name },
      ): Node<IAutoMovieModelRelation<Affordance>>[] => [
        { type: "on", things: [`runner-${name}`], of: `rail-${name}` },
        { type: "on", things: [{ part: `runner-${name}`, end: "y-min" }], of: "foot-plate" },
        { type: "apart", things: [`rail-${name}`], from: ["cross-front"] },
        { type: "apart", things: [`hold-${name}`, `hold-post-${name}`], from: ["seat"] },
      ]),
      { type: "apart", things: ["hold-bar"], from: ["spine-front", "spine"] },
      ...(loaded
        ? [{ type: "above", things: ["discs-left", "discs-right"] } satisfies Node<IAutoMovieModelRelation<Affordance>>]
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
    sites: touching([
      form.seat,
      ...form.sites,
      ...sides.flatMap((
        { side, foot, peg },
      ): Node<IAutoMovieModelSite<Affordance>>[] => [
        {
          id: foot,
          at: {
            part: "foot-plate", align: { z: "min" }, offset: { x: scaled(scaled<never>(side, 0.25), q("plateWidth")) },
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
          },
          width: halfPlate, depth: q("plateHeight"), rides: "press",
        },
        {
          id: peg, rides: "press",
          at: {
            part: "pegs", offset: { y: scaled(side, seated) },
            facing: { out: { x: 0, y: side, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          radius: scaled(0.5, q("peg")),
        },
      ]),
    ]),
    physics: {
      mass: loaded ? sum(q("mass"), scaled(2, q("load"))) : q("mass"),
      shares: [{ parts: sled.map(({ id }) => id), mass: q("sledMass") }],
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Affordance = AutoMovieArchetypeLegPress.Affordance;
type Dimension = AutoMovieArchetypeLegPress.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
