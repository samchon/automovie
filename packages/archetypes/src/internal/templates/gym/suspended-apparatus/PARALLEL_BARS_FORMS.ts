import type { AutoMovieArchetypeParallelBars } from "../../../../templates/gym/AutoMovieArchetypeParallelBars";
import type { IParallelBarsForm } from "./IParallelBarsForm";

/** The form of each kind of bars. The section of the rails follows from their sizes. */
export const PARALLEL_BARS_FORMS: Readonly<
  Record<AutoMovieArchetypeParallelBars.Kind, Omit<IParallelBarsForm, "oval">>
> = {
  dipStation: { name: "dip station", feet: true, acoustic: "metal" },
  parallelBars: { name: "parallel bars", feet: false, acoustic: "wood" },
};
