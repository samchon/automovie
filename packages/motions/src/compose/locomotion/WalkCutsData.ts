import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

export namespace WalkCutsData {
  /*
   * Seconds over which a cut into a walk inertializes the outgoing pose (a
   * deliberate change of the whole body's action,
   * `AutoMovieMotionHumanCut.blend`).
   */
  export const BLEND: number = AutoMovieMotionHumanCut.blend("deliberate");

  /*
   * Seconds over which a jump's cut into a walk inertializes (provisional: half
   * the walk's `BLEND`; no measured value was read).
   */
  export const JUMP_BLEND: number = 0.15;

  /*
   * The cut a standing action makes into a walk: only once both feet are down.
   */
  export const SETTLED: readonly IAutoMovieMotionHumanInterruptRow[] = [
    {
      window: { start: "lastFootfall", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: BLEND,
    },
  ];
}
