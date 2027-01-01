import type { AutoMovieArchetypeBarrel } from "../../../../../templates/furniture/AutoMovieArchetypeBarrel";
import { kindsOf } from "../../authored-measures/kindsOf";

export const BARREL_KINDS: readonly AutoMovieArchetypeBarrel.Kind[] = kindsOf<AutoMovieArchetypeBarrel.Kind>({
  steelDrum: true,
  keg: true,
});
