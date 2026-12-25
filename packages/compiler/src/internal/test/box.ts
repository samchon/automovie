import type { IAutoMovieModelDeclaration } from "@automovie/interface";

export function box(width: number = 1): IAutoMovieModelDeclaration {
  return {
    type: "model", id: "box", name: "Box",
    draw: { family: "box", units: {} }, physics: null,
    parts: [{ id: "shape", shape: { type: "box", width, height: 2, depth: 3 } }],
  };
}
