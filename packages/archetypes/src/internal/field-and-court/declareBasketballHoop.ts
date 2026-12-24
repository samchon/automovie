import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { touching } from "../contact-surfaces/touching";
import { BASKETBALL_HOOP_BASKET } from "./BASKETBALL_HOOP_BASKET";
import { BASKETBALL_HOOP_BOARD_BELOW_RING } from "./BASKETBALL_HOOP_BOARD_BELOW_RING";
import { BASKETBALL_HOOP_HOLD } from "./BASKETBALL_HOOP_HOLD";
import { BASKETBALL_HOOP_RING_RODS } from "./BASKETBALL_HOOP_RING_RODS";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";

/**
 * A backboard facing +Z with a bracket that holds a level ring before it, the
 * net under the ring and, when asked for, the pole behind the board.
 *
 * @todo The net is drawn and gives way to nothing. The compiler's cloth cannot yet
 *   hang from a ring and give under a ball; such a cloth replaces its panels.
 */
export function declareBasketballHoop(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeGoal.Dimension>,
  params: AutoMovieArchetypeBasketballHoop.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBasketballHoop.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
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
  const turn = (start: number, rods: number): number =>
    start + 360 * rods / BASKETBALL_HOOP_RING_RODS;
  /*
   * @todo A hand can take the ring anywhere, and these three bars are places on
   * it. The compiler has no contact that runs along a circle; one on the whole
   * ring replaces them, and the movement then says where the hands go.
   */
  const hold: number = params.hold ?? BASKETBALL_HOOP_HOLD;
  const basket =
    params.basket === null
      ? null
      : { ...BASKETBALL_HOOP_BASKET, ...params.basket };
  const { pole } = params;
  /** Half a flat panel's width and its distance from the middle, of a radius. */
  const flat = basket === null ? 0 : Math.PI / basket.loops;
  const edge = (radius: number) => radius * Math.sin(flat);
  const near = (radius: number) => radius * Math.cos(flat);
  const grips = [
    { name: "rim", turn: 0 },
    { name: "rimLeft", turn: -hold },
    { name: "rimRight", turn: hold },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "basketballHoop",
    name: GOAL_BUILD_NAMES.basketballHoop,
    draw,
    parts: [
      {
        id: "backboard",
        color: "#e8f1f5",
        shape: { type: "box", width, height: board, depth: thickness },
      },
      {
        id: "bracket",
        color: "#d9531e",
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
        color: "#d9531e",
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
              color: "#f5f5f5",
              shape: {
                type: "net" as const,
                corners: [
                  { x: ({ operator: "*", left: around, right: -edge(1) } as const), y: 0 },
                  { x: ({ operator: "*", left: around, right: edge(1) } as const), y: 0 },
                  { x: edge(basket.mouth / 2), y: basket.length },
                  { x: -edge(basket.mouth / 2), y: basket.length },
                ],
                pitch: basket.pitch,
                width: basket.twine,
                depth: basket.twine,
              },
            },
          ]),
      ...(pole
        ? [
            {
              id: "pole",
              color: "#4a4f55",
              shape: {
                type: "strut" as const,
                radius: pole.radius,
                from: { part: null, offset: { z: -pole.behind } },
                to: { part: null, offset: { y: middle, z: -pole.behind } },
              },
            },
            {
              id: "pole-arm",
              color: "#4a4f55",
              shape: {
                type: "strut" as const,
                radius: pole.radius,
                from: { part: null, offset: { y: middle, z: -pole.behind } },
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
              at: { part: null, offset: { y: under, z: reach } },
              course: { type: "circle" },
              count: basket.loops,
            },
          ],
    relations: pole
      ? [{ type: "apart", things: ["pole"], from: ["backboard"] }]
      : [],
    connections: [
      ...(basket === null
        ? []
        : [
            {
              // From the ring in toward the narrower mouth below.
              parent: {
                part: null,
                offset: { z: ({ operator: "*", left: around, right: near(1) } as const) },
                facing: {
                  out: { x: 1, y: 0, z: 0 },
                  along: {
                    to: { part: null, offset: { y: -basket.length, z: near(basket.mouth / 2) } },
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
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeBasketballHoop.Affordance>, AutoMovieArchetypeGoal.Dimension> => ({
          id: name,
          kind: "bar",
          symmetry: "round",
          // On its rod's middle, +Y out from the ring's centre. The rod's
          // straight run gives the bar's length.
          at: {
            part: "ring",
            turn: { x: 90, z: turn },
            reach: { y: around },
          },
          grip: "hook",
          aperture: bar,
        }),
      ),
      {
        id: "board",
        kind: "surface",
        at: {
          part: "backboard",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: board,
      },
      {
        id: "rimOpening",
        kind: "circular-aperture",
        at: { part: "ring" },
        radius: opening,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
