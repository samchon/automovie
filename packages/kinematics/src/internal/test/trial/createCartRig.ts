import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";

/** A wheel of 0.25 m. Its axle is the joint `<id>Hub` along `X`, and its tread is the site `<id>Tread`. */
interface IWheel {
  readonly id: string;

  /** Its place in the bed, metres. Absent, its middle. */
  readonly at?: IAutoMovieVector3;

  /** Whether it hangs on the upright joint `<id>Fork`, straight under its axis. */
  readonly steers?: boolean;
}

/**
 * A bed on wheels that heads along `+Z`, with the flat site `deck` on it.
 *
 * Every joint has one turn without a range, with the id `turn`. Its origin is as high as a hub.
 */
export function createCartRig(id: string, wheels: readonly IWheel[]): IAutoMovieRig {
  return testInputs.createCartRig(id, wheels);
}
