import type { IAutoMovieFrameBase } from "@automovie/interface";

import { onBody } from "./onBody";

/** The cart of `createDrive` where its bases alone place it, or where it is without some statements. */
export function cartWithout(without?: readonly string[]): IAutoMovieFrameBase {
  return { type: "base", frame: onBody("cart"), ...(without === undefined ? {} : { without }) };
}
