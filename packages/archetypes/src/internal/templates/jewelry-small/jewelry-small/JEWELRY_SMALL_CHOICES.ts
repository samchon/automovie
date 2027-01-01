import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeJewelrySmall } from "../../../../templates/props/AutoMovieArchetypeJewelrySmall";

export const JEWELRY_SMALL_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeJewelrySmall.Kind>({
    earring: true,
    bracelet: true,
    decorativeHairpin: true,
  }),
} as const;
