import type { IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { placeBox } from "../../../internal/test/staging/placeBox";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/**
 * An even square stick that stands upright with its middle at a place, for a pole, a handle or a
 * tool. Its ends are the sites `top` and `bottom` and its middle is `middle`.
 */
export function stick({ id, radius, length, mass, at = ORIGIN }: stick.ISize): IAutoMovieStagingBody {
  return placeBox({ id, half: { x: radius, y: length / 2, z: radius }, mass, at });
}
export namespace stick {
  /** Its name and size. */
  export interface ISize {
    readonly id: string;

    /** Metres from its middle line to each side. */
    readonly radius: number;

    /** Metres from end to end. */
    readonly length: number;

    /** Kilograms, or `null` for one that never moves. */
    readonly mass: number | null;

    /** Where its middle is. The origin when absent, for one that something else places. */
    readonly at?: IAutoMovieVector3;
  }

  /** The body without a place of its own. What holds it places it. */
  export function loose({ start: _, ...body }: IAutoMovieStagingBody): IAutoMovieStagingBody {
    return body;
  }
}
