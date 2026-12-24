import type { IAutoMovieFrameOffset, IAutoMovieVector3 } from "@automovie/interface";

import { tableAt } from "./tableAt";

/** A bench before a standing person, for work with the hands. It never moves. */
export function workBench(): tableAt.ITable {
  return tableAt({ x: 0, y: workBench.TOP, z: MIDDLE }, { x: 0.6, z: 0.27, kind: "workbench" });
}
export namespace workBench {
  /** Metres from the ground to its top. */
  export const TOP: number = 0.92;

  /** A spot on it in metres of the world, turned by some degrees about the vertical. */
  export function spot(x: number, z: number, degrees: number = 0): IAutoMovieFrameOffset {
    return tableAt.spot({ x, z: z - MIDDLE }, degrees);
  }

  /** The same spot for a thing that stands there from the first second on. */
  export function place(x: number, z: number, above: number = 0): IAutoMovieVector3 {
    return { x, y: TOP + above, z };
  }
}

/** Metres from the person to the middle of the bench. */
const MIDDLE: number = 0.55;
