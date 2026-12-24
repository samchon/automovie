import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/** Whether an event of a production is one that its shot declares, and not one that its motion has of itself. */
export function isDeclaredEvent(
  { staged, act }: Pick<IAutoMovieCompilerFilm.IEvent, "staged" | "act">,
): boolean {
  return !staged && !act;
}
