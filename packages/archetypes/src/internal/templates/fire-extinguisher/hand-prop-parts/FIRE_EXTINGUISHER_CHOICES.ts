import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeFireExtinguisher } from "../../../../templates/props/AutoMovieArchetypeFireExtinguisher";

export const FIRE_EXTINGUISHER_CHOICES = {
  kind: kindsOf<Exclude<AutoMovieArchetypeFireExtinguisher.Kind, "specimen">>({
    lb2_5: true,
    lb5: true,
    lb10: true,
    lb10Short: true,
    lb20: true,
    lb30: true,
  }),
} as const;
