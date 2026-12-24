import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { MATTRESS_COLOR } from "./MATTRESS_COLOR";

const PLATFORM = { frame: "#8a6a4a", mattress: MATTRESS_COLOR } as const;

const METAL = { frame: "#c9cdd2", mattress: MATTRESS_COLOR } as const;

/** Authored colors of the framed beds; none was matched to a product. */
export const BED_COLORS: Readonly<AutoMovieArchetypeBed.IColors> = {
  single: PLATFORM,
  double: PLATFORM,
  bunk: { frame: "#c8a77a", mattress: MATTRESS_COLOR },
  crib: METAL,
  hospital: { ...METAL, tyre: "#3a3d42" },
  gurney: { ...METAL, tyre: "#3a3d42" },
};
