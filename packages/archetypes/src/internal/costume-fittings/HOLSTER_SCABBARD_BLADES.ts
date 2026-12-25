import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every blade a scabbard is made to, for a caller that reads them at run time. */
export const HOLSTER_SCABBARD_BLADES: readonly AutoMovieArchetypeHolster.ScabbardBlade[] =
  kindsOf<AutoMovieArchetypeHolster.ScabbardBlade>({
    crecy: true,
    regent: true,
    knight: true,
    poitiers: true,
    sabre: true,
    katana: true,
    rapier: true,
  });
