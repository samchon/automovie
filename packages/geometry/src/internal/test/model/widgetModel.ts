import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** A box whose width is a dimension, with the fields that a case states otherwise. */
export function widgetModel(
  overrides: Partial<IAutoMovieModelDeclaration> = {},
): IAutoMovieModelDeclaration {
  return {
    type: "model",
    id: "widget",
    name: "Widget",
    draw: { family: "widget", units: { width: "m" }, fixed: { width: 1 } },
    physics: null,
    parts: [
      {
        id: "shape",
        color: "#111111",
        shape: { type: "box", width: { dimension: "width" }, height: 1, depth: 1 },
      },
    ],
    ...overrides,
  };
}
