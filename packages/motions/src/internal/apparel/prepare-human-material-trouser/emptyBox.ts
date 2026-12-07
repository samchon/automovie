import type { IAutoMoviePropBox } from "@automovie/interface";

/** A box holding nothing, which any added point replaces. */
export function emptyBox(): IAutoMoviePropBox {
  return {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
}
