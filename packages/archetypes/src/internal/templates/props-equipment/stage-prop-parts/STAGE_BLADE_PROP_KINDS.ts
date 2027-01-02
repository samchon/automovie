import type { AutoMovieArchetypeStageBladeProp } from "../../../../templates/props/AutoMovieArchetypeStageBladeProp";
import { kindsOf } from "../authored-measures/kindsOf";

export const STAGE_BLADE_PROP_KINDS: readonly AutoMovieArchetypeStageBladeProp.Kind[] = kindsOf<AutoMovieArchetypeStageBladeProp.Kind>({
  foil: true,
  epee: true,
  sabre: true,
  shinai: true,
  longsword: true,
});
