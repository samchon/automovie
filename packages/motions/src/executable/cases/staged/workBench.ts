import type { IAutoMovieFrameOffset, IAutoMovieStagingBody } from "@automovie/interface";

import { tableAt } from "./tableAt";

/** A bench before a standing person, for work with the hands. It never moves. */
export function workBench(): IAutoMovieStagingBody {
  return tableAt({ x: 0, y: workBench.TOP, z: MIDDLE }, { x: 0.6, z: 0.27 });
}
export namespace workBench {
  /** Metres from the ground to its top. */
  export const TOP: number = 0.92;

  /** A spot on it in metres of the world, turned by some degrees about the vertical. */
  export function spot(x: number, z: number, degrees: number = 0): IAutoMovieFrameOffset {
    return tableAt.spot({ x, z: z - MIDDLE }, degrees);
  }

  /** The same spot for a thing that stands there from the first second on. */
  export function place(x: number, z: number, above: number = 0): { readonly x: number; readonly y: number; readonly z: number } {
    return { x, y: TOP + above, z };
  }

  /** The body at another place, turned, such as a box that leans. */
  export function leaned(body: IAutoMovieStagingBody, place: NonNullable<IAutoMovieStagingBody["start"]>["place"]): IAutoMovieStagingBody {
    return { ...body, start: { in: { type: "world" }, place } };
  }
}

/** Metres from the person to the middle of the bench. */
const MIDDLE: number = 0.55;
