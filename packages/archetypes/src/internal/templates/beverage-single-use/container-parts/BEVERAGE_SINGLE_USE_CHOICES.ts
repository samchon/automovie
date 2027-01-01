import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeBeverageSingleUse } from "../../../../templates/props/AutoMovieArchetypeBeverageSingleUse";

export const BEVERAGE_SINGLE_USE_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeBeverageSingleUse.Kind>({
    takeawayCup: true,
    takeawayLid: true,
    beverageCan: true,
  }),
} as const;
