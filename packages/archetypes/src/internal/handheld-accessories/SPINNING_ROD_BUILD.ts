import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { LONG_IMPLEMENT_DRAW_ROD_GRIP } from "../hand-tool-geometry/LONG_IMPLEMENT_DRAW_ROD_GRIP";

/**
 * Authored build of a spinning rod whose author states no other, metres; no rod
 * was measured.
 */
export const SPINNING_ROD_BUILD: Readonly<
  Record<AutoMovieArchetypeSpinningRod.BuildDimension, number>
> = {
  gripLength: LONG_IMPLEMENT_DRAW_ROD_GRIP,
  blankDiameter: 0.012,
  tipDiameter: 0.002,
  reelDrop: 0.07,
  spool: 0.04,
  spoolLength: 0.02,
  handleReach: 0.055,
  knobDiameter: 0.016,
  knobLength: 0.025,
  guide: 0.01,
  line: 0.0003,
};
