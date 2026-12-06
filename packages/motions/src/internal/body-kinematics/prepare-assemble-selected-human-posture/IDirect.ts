import type { IAutoMovieBone } from "@automovie/interface";

/**
 * A bone of the body and its index.
 */
export interface IDirect {
  bone: IAutoMovieBone["bone"];
  index: number;
}
