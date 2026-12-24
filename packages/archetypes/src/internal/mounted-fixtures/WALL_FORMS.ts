import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";

/** The form of each named wall. */
export const WALL_FORMS: Readonly<
  Record<AutoMovieArchetypeWall.Kind, Readonly<AutoMovieArchetypeWall.IForm>>
> = {
  full: { name: "wall", seat: false },
  low: { name: "low wall", seat: true },
};
