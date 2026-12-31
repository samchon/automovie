import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { Xyz } from "./Xyz";
import { facing } from "./facing";

/** A port of a carrier or a filling. */
export function port(
  xyz: Xyz,
  out: Xyz,
  along?: Xyz,
  accepts: "base" | "support" | "both" = "both",
): IAutoMoviePartLeaf.IPort {
  return { frame: facing(xyz, out, along), accepts };
}
