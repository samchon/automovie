import type { AutoMovieArchetypePourVessel } from "../../../../templates/props/AutoMovieArchetypePourVessel";
import { kindsOf } from "../authored-measures/kindsOf";

export const POUR_VESSEL_KINDS: readonly AutoMovieArchetypePourVessel.Kind[] = kindsOf<AutoMovieArchetypePourVessel.Kind>({
  cup: true,
  pitcher: true,
});
