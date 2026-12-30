import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { squareNet } from "../contact-surfaces/squareNet";
import { touching } from "../contact-surfaces/touching";
import { BASKETBALL_HOOP_BASKET } from "./BASKETBALL_HOOP_BASKET";
import { COURT_COLORS } from "./COURT_COLORS";
import { netHem } from "./netHem";
import { netOpening } from "./netOpening";

/**
 * A backboard facing +Z with a bracket that holds a level ring before it, the
 * net under the ring and, when asked for, the pole behind the board.
 *
 * The net is drawn and gives way to nothing: a ball falls through it. With a measured
 * mesh it is one limp tube that hangs from the ring, and a ball pushes it out on its
 * way down.
 */
export function declareBasketballHoop(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBasketballHoop.Dimension>,
  params: AutoMovieArchetypeBasketballHoop.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBasketballHoop.Affordance,
  AutoMovieArchetypeBasketballHoop.Dimension
> {
  const colors = { ...COURT_COLORS.basketballHoop, ...params.colors };
  const width = { dimension: "width" } as const;
  const board = { dimension: "board" } as const;
  const thickness = { dimension: "thickness" } as const;
  const bar = { dimension: "bar" } as const;
  const offset = { dimension: "offset" } as const;
  const mass = { dimension: "mass" } as const;
  // The rods' middles stand half a rod's thickness below the ring's height.
  const level = ({
    operator: "+",
    left: { dimension: "height" },
    right: { operator: "*", left: { dimension: "bar" }, right: -0.5 },
  } as const);
  // The circle through the rods' middles clears the inside by half a rod.
  const around = ({
    operator: "+",
    left: { operator: "*", left: { dimension: "ring" }, right: 0.5 },
    right: { operator: "*", left: { dimension: "bar" }, right: 0.5 },
  } as const);
  const rod = ({
    operator: "*",
    left: { dimension: "bar" },
    right: 0.5,
  } as const);
  const opening = ({
    operator: "*",
    left: { dimension: "ring" },
    right: 0.5,
  } as const);
  const reach = ({
    operator: "+",
    left: { dimension: "offset" },
    right: { operator: "*", left: { dimension: "ring" }, right: 0.5 },
  } as const);
  const foot = ({
    operator: "+",
    left: { dimension: "height" },
    right: -(params.drop ?? BASKETBALL_HOOP_BOARD_BELOW_RING),
  } as const);
  // The board's middle, where the pole's arm holds it, and the ring's underside.
  const middle = ({
    operator: "+",
    left: foot,
    right: { operator: "*", left: { dimension: "board" }, right: 0.5 },
  } as const);
  const under = ({
    operator: "-",
    left: { dimension: "height" },
    right: { dimension: "bar" },
  } as const);
  /** The ring's turn, degrees, `rods` rod sectors on from `start`. */
  const turn = (start: number, rods: number) =>
    sum<AutoMovieArchetypeBasketballHoop.Dimension>(
      start, quotient<AutoMovieArchetypeBasketballHoop.Dimension>(scaled<never>(360, rods), BASKETBALL_HOOP_RING_RODS),
    );
  /*
   * Three bars of the ring are named for hands. The author turns them to where the
   * ring is taken.
   */
  const hold: number = params.hold ?? BASKETBALL_HOOP_HOLD;
  const basket =
    params.basket === null
      ? null
      : { ...BASKETBALL_HOOP_BASKET, ...params.basket };
  const { pole } = params;
  const rimEdge = { dimension: "rimEdge" } as const;
  const mouthEdge = { dimension: "mouthEdge" } as const;
  const rimNear = { dimension: "rimNear" } as const;
  const mouthNear = { dimension: "mouthNear" } as const;
  const { mesh } = params;
  const grips = [
    { name: "rimGrip", turn: 0 },
    { name: "leftRimGrip", turn: scaled<never>(-1, hold) },
    { name: "rightRimGrip", turn: hold },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "basketballHoop",
    name: "basketball hoop",
    groups: basket === null || mesh === undefined ? [] : [{
      index: "loop",
      count: { name: "loops", value: basket.loops, least: 3, reason: "At least three loops hold the basket." },
      each: {
        held: { "net-stop": ["loop{loop}"] },
        sheetCarries: { "net-stop": ["net-{loop}"] },
      },
    }],
    draw: basket === null ? draw : {
      ...draw,
      laws: {
        ...draw.laws,
        rimRadius: around,
        halfSector: { operator: "/", left: 180, right: basket.loops },
        mouthRadius: { operator: "*", left: 0.5, right: basket.mouth },
        rimEdge: { type: "projection", length: "rimRadius", angle: "halfSector", axis: "across" },
        rimNear: { type: "projection", length: "rimRadius", angle: "halfSector", axis: "along" },
        mouthEdge: { type: "projection", length: "mouthRadius", angle: "halfSector", axis: "across" },
        mouthNear: { type: "projection", length: "mouthRadius", angle: "halfSector", axis: "along" },
      },
    },
    parts: [
      {
        id: "backboard",
        color: colors.board,
        shape: { type: "box", width, height: board, depth: thickness },
      },
      {
        id: "bracket",
        color: colors.ring,
        shape: {
          type: "strut",
          radius: rod,
          from: { part: null, offset: { y: level } },
          to: { part: null, offset: { y: level, z: offset } },
        },
      },
      {
        // The rods' middles lie on the circle, the first at the front.
        id: "ring",
        color: colors.ring,
        shape: {
          type: "torus",
          radius: around,
          tube: rod,
          segments: BASKETBALL_HOOP_RING_RODS,
          arc: { from: turn(90, -0.5), to: turn(450, -0.5) },
          radii: "face",
        },
      },
      ...(basket === null
        ? []
        : [
            {
              // One flat panel, narrowing down from the ring.
              id: "net",
              color: colors.net,
              // The undrawn stop has the mass of a measured net.
              ...(mesh === undefined ? {} : { drawn: true as const }),
              shape: squareNet<AutoMovieArchetypeBasketballHoop.Dimension>({
                corners: [
                  { x: scaled(-1, rimEdge), y: 0 },
                  { x: rimEdge, y: 0 },
                  { x: mouthEdge, y: basket.length },
                  { x: scaled(-1, mouthEdge), y: basket.length },
                ],
                pitch: basket.pitch,
                twine: basket.twine,
              }),
            },
            ...(mesh === undefined
              ? []
              : [
                  {
                    // Undrawn: the ball meets it and it has the net's mass.
                    id: "net-stop",
                    color: colors.net,
                    opacity: 0,
                    mass: mesh.mass,
                    shape: {
                      type: "loft" as const,
                      closed: true,
                      outer: [
                        { y: scaled<never>(-1, basket.length), radius: { dimension: "mouthRadius" as const }, segments: basket.loops },
                        { y: 0, radius: around, segments: basket.loops },
                      ],
                      inner: [
                        { y: scaled<never>(-1, basket.length), radius: difference<AutoMovieArchetypeBasketballHoop.Dimension>({ dimension: "mouthRadius" }, basket.twine), segments: basket.loops },
                        { y: 0, radius: difference(around, basket.twine), segments: basket.loops },
                      ],
                    },
                    yields: {
                      type: "sheet" as const,
                      along: "y" as const,
                      fabric: mesh.fabric,
                      source: mesh.source,
                      held: [],
                      carries: [],
                      open: netOpening<AutoMovieArchetypeBasketballHoop.Dimension>(basket),
                    },
                  },
                ]),
          ]),
      ...(pole
        ? [
            {
              id: "pole",
              color: colors.pole,
              shape: {
                type: "strut" as const,
                radius: pole.radius,
                from: { part: null, offset: { z: scaled<never>(-1, pole.behind) } },
                to: { part: null, offset: { y: middle, z: scaled<never>(-1, pole.behind) } },
              },
            },
            {
              id: "pole-arm",
              color: colors.pole,
              shape: {
                type: "strut" as const,
                radius: pole.radius,
                from: { part: null, offset: { y: middle, z: scaled<never>(-1, pole.behind) } },
                to: { part: "backboard", align: { z: "min" as const } },
              },
            },
          ]
        : []),
    ],
    repeats:
      basket === null
        ? []
        : [
            {
              parts: ["net"],
              // Where one side hangs from the ring, by the frame of its copy.
              sites:
                mesh === undefined
                  ? []
                  : touching([
                      netHem<string, AutoMovieArchetypeBasketballHoop.Dimension>(
                        "loop",
                        {
                          x: scaled(-1, rimEdge),
                          y: 0,
                          z: rimNear,
                        },
                        {
                          x: rimEdge,
                          y: 0,
                          z: rimNear,
                        },
                        { x: 0, y: 0, z: 1 },
                        scaled<AutoMovieArchetypeBasketballHoop.Dimension>(4, basket.twine),
                      ),
                    ]),
              at: { part: null, offset: { y: under, z: reach } },
              course: { type: "circle" },
              count: basket.loops,
            },
          ],
    relations: pole
      ? [{ type: "apart", things: ["pole"], from: ["backboard"] }]
      : [],
    fits: [
      { parts: ["bracket", "ring"], depth: rod },
      ...(pole ? [{ parts: ["pole", "pole-arm"], depth: pole.radius }] : []),
      // Neighbouring panels share the twine between them.
      ...(basket === null ? [] : [{ parts: ["net"], depth: scaled<AutoMovieArchetypeBasketballHoop.Dimension>(0.5, basket.twine) }]),
    ],
    connections: [
      ...(basket === null
        ? []
        : [
            ...(mesh === undefined
              ? []
              : [
                  {
                    // Its corners lie between the panels, the first of which looks to the front.
                    parent: {
                      part: null,
                      offset: { y: under, z: reach },
                      turn: { y: difference<AutoMovieArchetypeBasketballHoop.Dimension>(-90, { dimension: "halfSector" }) },
                    },
                    child: { part: "net-stop" },
                  },
                ]),
            {
              // From the ring in toward the narrower mouth below.
              parent: {
                part: null,
                offset: { z: rimNear },
                facing: {
                  out: { x: 1, y: 0, z: 0 },
                  along: {
                    to: { part: null, offset: { y: scaled<never>(-1, basket.length), z: mouthNear } },
                  },
                },
              },
              child: {
                part: "net",
                facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
              },
            },
          ]),
      {
        parent: { part: null, offset: { y: foot } },
        child: { part: "backboard", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { y: level, z: reach } },
        child: { part: "ring" },
      },
    ],
    sites: touching([
      ...grips.map(
        ({
          name,
          turn,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeBasketballHoop.Affordance>, AutoMovieArchetypeBasketballHoop.Dimension> => ({
          id: name,
          symmetry: "round",
          // On its rod's middle, +Y out from the ring's centre. The rod's
          // straight run gives the bar's length.
          at: {
            part: "ring",
            turn: { x: 90, z: turn },
            reach: { y: around },
          },
          aperture: bar,
        }),
      ),
      {
        id: "board",
        at: {
          part: "backboard",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: board,
      },
      {
        id: "rimMouth",
        at: { part: "ring" },
        radius: opening,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}

/**
 * How many rods a basketball ring is drawn with.
 */
const BASKETBALL_HOOP_RING_RODS: number = 16;

/**
 * How far round the ring from its front each of its side holds lies when the
 * author gives no other place, degrees. An estimate.
 */
const BASKETBALL_HOOP_HOLD: number = 45;

/**
 * How far the backboard's bottom edge lies below the ring's top, metres: FIBA
 * Basketball Equipment 1.1.5, the rectangle's base level with the ring's top
 * and 150 mm above the backboard's bottom edge.
 */
const BASKETBALL_HOOP_BOARD_BELOW_RING: number = 0.15;
