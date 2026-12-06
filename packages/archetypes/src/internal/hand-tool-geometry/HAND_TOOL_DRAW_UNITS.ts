import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { HandToolDrawDimension } from "./HandToolDrawDimension";

/** Units shared by the hand-tool bands and whole table-knife model records. */
export const HAND_TOOL_DRAW_UNITS: Readonly<
  Record<HandToolDrawDimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  gripDiameter: "m",
  blade: "m",
  bladeWidth: "m",
  bowl: "m",
  mass: "kg",
};
