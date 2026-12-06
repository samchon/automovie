import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_ESTIMATES } from "./BOAT_RECIPE_ESTIMATES";
import { BOAT_RECIPE_THWART } from "./BOAT_RECIPE_THWART";

import { BOAT_HULL_WOOD } from "./BOAT_HULL_WOOD";
import { UP } from "../world-axes/UP";

/**
 * Add one thwart and its seat: a board across the boat, its `seat` on its
 * front edge, the edge the sitter faces from.
 *
 * @param builder The boat under construction.
 * @param id The seat's affordance id.
 * @param height The board's top.
 * @param edge The station of its front edge, the sitter's knees' side.
 * @param width Its width across.
 * @param facing 1 for a sitter facing the bow, -1 for one facing the stern.
 * @param workingSeat Whether the sitter works on the oars from this fixed
 *   bearing.
 */
export function thwartBoatHull(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
  id: AutoMovieArchetypeBoat.Affordance,
  height: number,
  edge: number,
  width: number,
  facing: number,
  workingSeat: boolean = false,
): void {
  const board: number = BOAT_RECIPE_ESTIMATES.seat;
  builder.box(
    `seat-${id}`,
    AutoMovieEngineVector3.create(width, board, BOAT_RECIPE_THWART),
    AutoMovieEngineVector3.create(
      0,
      height - board / 2,
      edge - (facing * BOAT_RECIPE_THWART) / 2,
    ),
    {
      color: BOAT_HULL_WOOD,
      surface: "wood",
    },
  );
  builder.affordance({
    id,
    kind: "seat",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, height, edge),
      UP,
      AutoMovieEngineVector3.create(facing, 0, 0),
    ),
    extent: null,
    depth: BOAT_RECIPE_THWART,
    width,
    ...(workingSeat ? { workingSeat } : {}),
  });
}
