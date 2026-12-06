import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

/**
 * The mirror image of a left-side frame across the midline (z to -z), with
 * `v` turned over so its normal still points up the chain.
 */
export function humanLimbFrameMirror(
  f: IAutoMovieLoftSectionFrame,
): IAutoMovieLoftSectionFrame {
  return {
    origin: [f.origin[0], f.origin[1], -f.origin[2]],
    u: [f.u[0], f.u[1], -f.u[2]],
    v: [-f.v[0], -f.v[1], f.v[2]],
  };
}
