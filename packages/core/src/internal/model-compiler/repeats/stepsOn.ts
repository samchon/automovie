import type { AutoMovieModelSpace } from "@automovie/interface";

/** Whether the length that places share holds one more step after the last. */
export function stepsOn(space: AutoMovieModelSpace | undefined): boolean {
  return space === "start" || typeof space === "object";
}
