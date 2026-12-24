import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";

/** White porcelain. */
const PORCELAIN = {
  material: "ceramic",
  acoustic: "stone",
  color: "#f2efe8",
} as const;

/** The outline, the matter and the look of each piece that has a name. */
export const TABLEWARE_FORMS: Readonly<
  Record<AutoMovieArchetypeTableware.Kind, AutoMovieArchetypeTableware.IForm>
> = {
  plate: { ...PORCELAIN, name: "plate", outline: "round" },
  platter: { ...PORCELAIN, name: "platter", outline: "rectangular" },
  saucer: { ...PORCELAIN, name: "saucer", outline: "round" },
};
