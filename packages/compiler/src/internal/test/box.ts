import type { IAutoMovieModelDeclaration } from "@automovie/interface";

export function box(width: number = 1): IAutoMovieModelDeclaration {
  return {
    type: "model", id: "box", name: "Box", location: { file: "box.ts", line: 1, column: 1 },
    draw: { family: "box", units: {} }, physics: null,
    parts: [{ id: "shape", shape: { type: "box", width, height: 2, depth: 3 } }],
  };
}
