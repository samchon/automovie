import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeCarryBasket } from "../../../../templates/props/AutoMovieArchetypeCarryBasket";

export const CARRY_BASKET_CHOICES = {
  model: kindsOf<Exclude<AutoMovieArchetypeCarryBasket.Model, "specimen">>({
    risatorp25: true,
    risatorp42: true,
  }),
} as const;
