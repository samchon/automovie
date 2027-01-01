import type { AutoMovieArchetypeScenicBasket } from "../../../../templates/props/AutoMovieArchetypeScenicBasket";
import { kindsOf } from "../authored-measures/kindsOf";

export const SCENIC_BASKET_KINDS: readonly AutoMovieArchetypeScenicBasket.Kind[] = kindsOf<AutoMovieArchetypeScenicBasket.Kind>({
  coilBasket: true,
  woodenFishBasket: true,
});
