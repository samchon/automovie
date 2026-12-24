import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import type { IStageBladeProfile } from "./IStageBladeProfile";

const PLAIN = { bow: false, binding: false } as const;

/** The parts, hold and colour of each authored silhouette. */
export const STAGE_BLADE_PROFILES: Readonly<
  Record<AutoMovieArchetypeStageBladeProp.Kind, IStageBladeProfile>
> = {
  foil: { ...PLAIN, guard: "bell", color: "#c1b1e8", hold: "power", cuts: false },
  epee: { ...PLAIN, guard: "bell", color: "#acd3ea", hold: "power", cuts: false },
  sabre: { guard: "bell", color: "#edbf9b", hold: "power", cuts: true, bow: true, binding: false },
  shinai: { guard: "disc", color: "#d6ae73", hold: "two-hand", cuts: true, bow: false, binding: true },
  longsword: { ...PLAIN, guard: "cross", color: "#b9b3ce", hold: "two-hand", cuts: true },
};
