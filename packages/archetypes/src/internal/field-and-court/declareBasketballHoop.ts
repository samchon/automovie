import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { BASKETBALL_HOOP_BOARD_BELOW_RING } from "./BASKETBALL_HOOP_BOARD_BELOW_RING";
import { BASKETBALL_HOOP_HOLD } from "./BASKETBALL_HOOP_HOLD";
import { BASKETBALL_HOOP_RING_RODS } from "./BASKETBALL_HOOP_RING_RODS";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";

/** A backboard facing +Z with a bracket that holds a level ring before it. */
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
  const level = ({ operator: "+", left: { dimension: "height" }, right: { operator: "*", left: { dimension: "bar" }, right: -0.5 } } as const);
  // The circle through the rods' middles clears the inside by half a rod.
  const around = ({ operator: "+", left: { operator: "*", left: { dimension: "ring" }, right: 0.5 }, right: { operator: "*", left: { dimension: "bar" }, right: 0.5 } } as const);
  const rod = ({ operator: "*", left: { dimension: "bar" }, right: 0.5 } as const);
  const opening = ({ operator: "*", left: { dimension: "ring" }, right: 0.5 } as const);
  const reach = ({ operator: "+", left: { dimension: "offset" }, right: { operator: "*", left: { dimension: "ring" }, right: 0.5 } } as const);
  const foot = ({ operator: "+", left: { dimension: "height" }, right: -BASKETBALL_HOOP_BOARD_BELOW_RING } as const);
  /** The ring's turn, degrees, `rods` rod sectors on from `start`. */
  const turn = (start: number, rods: number): number =>
    start + 360 * rods / BASKETBALL_HOOP_RING_RODS;
  /*
   * @todo A hand can take the ring anywhere, and these three bars are places on
   * it. The compiler has no contact that runs along a circle; one on the whole
   * ring replaces them, and the movement then says where the hands go.
   */
  const hold: number = params.hold ?? BASKETBALL_HOOP_HOLD;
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
    ],
    connections: [
      {
        parent: { part: null, offset: { y: foot } },
        child: { part: "backboard", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { y: level, z: reach } },
        child: { part: "ring" },
      },
    ],
    sites: [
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
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
