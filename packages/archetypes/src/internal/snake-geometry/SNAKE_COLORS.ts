import type { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";

/** Authored colors of the snake, which its author may replace. */
export const SNAKE_COLORS: Readonly<
  Record<AutoMovieArchetypeSnake.Colored, string>
> = {
  head: "#c4643e",
  body: "#c4643e",
};
