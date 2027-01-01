import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeParallelBars } from "../../../../templates/gym/AutoMovieArchetypeParallelBars";

export const PARALLEL_BARS_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeParallelBars.Kind>({
    dipStation: true,
    parallelBars: true,
  }),
} as const;
