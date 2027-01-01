import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeSledgehammer } from "../../../../templates/props/AutoMovieArchetypeSledgehammer";

export const SLEDGEHAMMER_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeSledgehammer.Kind>({
    sledgehammer: true,
    pickaxe: true,
  }),
} as const;
