import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import type { IParallelBarsForm } from "./IParallelBarsForm";

/** The form of each kind of bars. */
export const PARALLEL_BARS_FORMS: Readonly<Record<AutoMovieArchetypeParallelBars.Kind, IParallelBarsForm>> = {
  dipStation: {
    name: "dip station",
    oval: false,
    feet: true,
    acoustic: "metal",
  },
  parallelBars: {
    name: "parallel bars",
    oval: true,
    feet: false,
    acoustic: "wood",
  },
};
