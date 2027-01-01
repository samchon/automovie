import type { AutoMovieArchetypeStageBladeProp } from "../../../../templates/props/AutoMovieArchetypeStageBladeProp";
import { STAGE_BLADE_LENGTHS } from "../stage-prop-geometry/STAGE_BLADE_LENGTHS";

export const STAGE_BLADE_PROP_REFERENCE: Readonly<
  Record<AutoMovieArchetypeStageBladeProp.Kind, Readonly<Record<"length" | "mass", number>>>
> = {
  foil: { length: STAGE_BLADE_LENGTHS.foil, mass: 0.2 },
  epee: { length: STAGE_BLADE_LENGTHS.epee, mass: 0.2 },
  sabre: { length: STAGE_BLADE_LENGTHS.sabre, mass: 0.2 },
  shinai: { length: STAGE_BLADE_LENGTHS.shinai, mass: 0.2 },
  longsword: { length: STAGE_BLADE_LENGTHS.longsword, mass: 0.2 },
};
