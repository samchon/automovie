import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import type { IStageBladeProfile } from "./IStageBladeProfile";

const PLAIN = { bow: false, binding: false } as const;

/** The parts and colour of each authored silhouette. */
export const STAGE_BLADE_PROFILES: Readonly<
  Record<AutoMovieArchetypeStageBladeProp.Kind, IStageBladeProfile>
> = {
  foil: { ...PLAIN, guard: "bell", color: "#c1b1e8", cuts: false },
  epee: { ...PLAIN, guard: "bell", color: "#acd3ea", cuts: false },
  sabre: {
    guard: "bell",
    color: "#edbf9b",
    cuts: true,
    bow: true,
    binding: false,
  },
  shinai: {
    guard: "disc",
    color: "#d6ae73",
    cuts: true,
    bow: false,
    binding: true,
  },
  longsword: { ...PLAIN, guard: "cross", color: "#b9b3ce", cuts: true },
};
