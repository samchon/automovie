import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeWalker } from "../../../../templates/props/AutoMovieArchetypeWalker";

export const WALKER_CHOICES = {
  variant: kindsOf<NonNullable<(AutoMovieArchetypeWalker.IParams | AutoMovieArchetypeWalker.IRollatorParams)["variant"]>>({
    standard: true,
    rollator: true,
  }),
} as const;
