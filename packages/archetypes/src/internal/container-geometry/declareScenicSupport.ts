import type { IAutoMovieModelSite } from "@automovie/interface";

/**
 * A level rectangle on top of a part, clear of the walls that stand on it, on
 * which another object rests.
 */
export function declareScenicSupport<Id extends "top" | "inside">(
  id: Id,
  part: string,
  clear: readonly string[] = [],
): IAutoMovieModelSite<Id> {
  return {
    id,
    kind: "stack-top",
    at: { part, align: { x: "center", y: "max", z: "center" } },
    cover: { clear },
  };
}
