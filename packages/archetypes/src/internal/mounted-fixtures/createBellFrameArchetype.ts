import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { BELL_FRAME_UNITS } from "./BELL_FRAME_UNITS";
import { declareBellFrame } from "./declareBellFrame";

type Dimension = AutoMovieArchetypeBellFrame.Dimension;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/** Declare a civic bell in an open timber frame. */
export function createBellFrameArchetype(
  params: AutoMovieArchetypeBellFrame.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<"step", Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.width !== undefined) fixed.width = params.width;
  if (params.depth !== undefined) fixed.depth = params.depth;
  if (params.height !== undefined) fixed.height = params.height;
  if (params.mass !== undefined) fixed.mass = params.mass;
  return declareBellFrame(params.location, params.id, {
    family: "bell frame",
    units: BELL_FRAME_UNITS,
    seed,
    fixed,
    limits: {
      width: positiveLimit("m", "Author-supplied bell frame width"),
      depth: positiveLimit("m", "Author-supplied bell frame depth"),
      height: positiveLimit("m", "Author-supplied bell frame height"),
      mass: positiveLimit("kg", "Author-supplied bell frame mass"),
    },
  });
}
