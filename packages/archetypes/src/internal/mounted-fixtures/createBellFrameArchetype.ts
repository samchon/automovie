import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { BELL_FRAME_BANDS } from "./BELL_FRAME_BANDS";
import { BELL_FRAME_UNITS } from "./BELL_FRAME_UNITS";
import { declareBellFrame } from "./declareBellFrame";

/** Draw and compile a civic bell in an open timber frame. */
export function createBellFrameArchetype(
  params: AutoMovieArchetypeBellFrame.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  "step",
  AutoMovieArchetypeBellFrame.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeBellFrame.Dimension,
    object
  >({
    family: "bell frame",
    units: BELL_FRAME_UNITS,
    seed,
    fixed: params,
    bands: BELL_FRAME_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBellFrame(dimensions.value, params.id),
  );
}
