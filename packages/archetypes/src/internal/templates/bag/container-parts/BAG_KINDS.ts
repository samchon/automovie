import type { AutoMovieArchetypeBag } from "../../../../templates/props/AutoMovieArchetypeBag";
import { kindsOf } from "../authored-measures/kindsOf";

export const BAG_KINDS: readonly AutoMovieArchetypeBag.Kind[] = kindsOf<AutoMovieArchetypeBag.Kind>({
  tote: true,
  backpack: true,
  suitcase: true,
  briefcase: true,
  toolbox: true,
  handbag: true,
  duffel: true,
});
