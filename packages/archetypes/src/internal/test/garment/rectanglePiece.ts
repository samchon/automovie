import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** A flat rectangular garment panel with an opening on each side. */
export function rectanglePiece(id: string, width = 0.2, height = 0.2): IAutoMovieGarmentDeclaration.IPiece {
  return {
    id,
    grain: { x: 0, y: 1 },
    placement: { translation: { x: 0, y: 0, z: 0 } },
    runs: [
      { id: "bottom", from: { x: 0, y: 0 }, allowance: 0, opening: "hem" },
      { id: "right", from: { x: width, y: 0 }, allowance: 0, opening: "right" },
      { id: "top", from: { x: width, y: height }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: 0, y: height }, allowance: 0, opening: "left" },
    ],
  };
}
