import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import type { IStageBladeProfile } from "./IStageBladeProfile";
import { STAGE_FENCING_PROP_SABRE_EDGE } from "./STAGE_FENCING_PROP_SABRE_EDGE";
import { STAGE_PRACTICE_SWORD_PROP_EDGE } from "./STAGE_PRACTICE_SWORD_PROP_EDGE";

/** The proportions and colours of the authored silhouettes. */
export const STAGE_BLADE_PROFILES: Readonly<
  Record<AutoMovieArchetypeStageBladeProp.Kind, IStageBladeProfile>
> = {
  foil: {
    grip: 0.17,
    shaft: 0.011,
    cap: 0.019,
    guard: 0.046,
    color: "#c1b1e8",
    hold: "power",
  },
  epee: {
    grip: 0.17,
    shaft: 0.017,
    cap: 0.019,
    guard: 0.073,
    color: "#acd3ea",
    hold: "power",
  },
  sabre: {
    grip: 0.17,
    shaft: 0.018,
    cap: 0.019,
    guard: 0.058,
    color: "#edbf9b",
    hold: "power",
    edge: STAGE_FENCING_PROP_SABRE_EDGE,
  },
  shinai: {
    grip: 0.26,
    shaft: 0.021,
    cap: 0.021,
    guard: 0.047,
    color: "#d6ae73",
    hold: "two-hand",
    edge: STAGE_PRACTICE_SWORD_PROP_EDGE,
  },
  longsword: {
    grip: 0.24,
    shaft: 0.029,
    cap: 0.029,
    guard: 0.082,
    color: "#b9b3ce",
    hold: "two-hand",
  },
};
