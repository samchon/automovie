import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import type { IStageBladeProfile } from "./IStageBladeProfile";

/** The guard, hold and colour of each authored silhouette. */
export const STAGE_BLADE_PROFILES: Readonly<
  Record<AutoMovieArchetypeStageBladeProp.Kind, IStageBladeProfile>
> = {
  foil: { guard: "bell", color: "#c1b1e8", hold: "power", cuts: false },
  epee: { guard: "bell", color: "#acd3ea", hold: "power", cuts: false },
  sabre: { guard: "bell", color: "#edbf9b", hold: "power", cuts: true },
  shinai: { guard: "disc", color: "#d6ae73", hold: "two-hand", cuts: true },
  longsword: { guard: "cross", color: "#b9b3ce", hold: "two-hand", cuts: true },
};
