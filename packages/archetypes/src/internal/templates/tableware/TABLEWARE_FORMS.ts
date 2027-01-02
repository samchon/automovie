import type { AutoMovieArchetypeTableware } from "../../../templates/props/household/AutoMovieArchetypeTableware";

/** Outline, matter, acoustic class and colour of each named tableware kind. */
export const TABLEWARE_FORMS: Readonly<
  Record<AutoMovieArchetypeTableware.Kind, AutoMovieArchetypeTableware.IForm>
> = {
  plate: { name: "plate", outline: "round", material: "ceramic", acoustic: "stone", color: "#f2efe8" },
  platter: { name: "platter", outline: "rectangular", material: "ceramic", acoustic: "stone", color: "#f2efe8" },
  saucer: { name: "saucer", outline: "round", material: "ceramic", acoustic: "stone", color: "#f2efe8" },
};
