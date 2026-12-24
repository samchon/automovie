import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";

/** The form of each named bar. */
export const BAR_FORMS: Readonly<
  Record<AutoMovieArchetypeBar.Kind, Readonly<AutoMovieArchetypeBar.IForm>>
> = {
  high: { name: "high bar", held: "posts" },
  grab: { name: "grab bar", held: "wall" },
  rail: { name: "rail", held: "posts" },
};
