import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeEarbuds } from "../../../../templates/props/AutoMovieArchetypeEarbuds";

export const EARBUDS_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeEarbuds.Kind>({
    earbud: true,
    chargingCase: true,
  }),
} as const;
