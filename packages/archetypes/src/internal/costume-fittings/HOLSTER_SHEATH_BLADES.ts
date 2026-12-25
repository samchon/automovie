import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every blade a sheath is made to, for a caller that reads them at run time. */
export const HOLSTER_SHEATH_BLADES: readonly AutoMovieArchetypeHolster.SheathBlade[] =
  kindsOf<AutoMovieArchetypeHolster.SheathBlade>({ dagger: true, knife: true });
