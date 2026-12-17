import type { IAutoMovieModelSite } from "@automovie/interface";

/** A level rectangle on top of a part on which another object rests. */
export function declareScenicSupport<Id extends "top" | "inside">(
  id: Id,
  part: string,
  width: number,
  depth: number,
): IAutoMovieModelSite<Id> {
  return {
    id,
    kind: "stack-top",
    at: { part, align: { x: "center", y: "max", z: "center" } },
    extent: [
      { x: -width / 2, y: 0, z: -depth / 2 },
      { x: width / 2, y: 0, z: -depth / 2 },
      { x: width / 2, y: 0, z: depth / 2 },
      { x: -width / 2, y: 0, z: depth / 2 },
    ],
  };
}
