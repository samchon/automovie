import type { IAutoMovieScheduleCue } from "@automovie/interface";

/** Distinct refusal choices in declaration order, skipping empty track slots. */
export function listScheduleCueNames(
  events: readonly IAutoMovieScheduleCue[],
): string[] {
  const names: Set<string> = new Set();
  events.forEach((event: IAutoMovieScheduleCue): void => {
    names.add(event.name);
  });
  return [...names];
}
