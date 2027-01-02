import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { garmentLimits } from "./garmentLimits";
import { AutoMovieArchetypeGarmentChart } from "../../../primitives/garment/AutoMovieArchetypeGarmentChart";

/**
 * Lower left at the chart origin.
 *
 * @param curved Ends that meet another strip at both corners to form a rim.
 *   Keep a midpoint between the seams so even an unsampled rim can bend around its support.
 */
export function declareStrip(
  params: AutoMovieArchetypeGarmentPiece.IStrip,
  curved: readonly ("bottom" | "top")[] = [],
): AutoMovieArchetypeGarmentPiece.IBlock {
  const {
    width,
    length,
    allowance,
    grain = { x: 0, y: 1 },
    free,
    ...piece
  } = params;
  const span = typeof width === "number"
    ? width
    : { at: 0, plus: { [width]: 1 } };
  const middle = {
    at: 0,
    of: [
      {
        measure: "x" as const,
        from: { x: 0, y: 0 },
        to: { x: span, y: 0 },
        times: 0.5,
      },
    ],
  };
  return {
    ...AutoMovieArchetypeGarmentChart.panel({
      ...piece,
      grain,
      runs: [
        {
          id: "bottom",
          from: { x: 0, y: 0 },
          allowance,
          opening: free?.bottom,
          ...(curved.includes("bottom") && { through: [{ x: middle, y: 0 }] }),
        },
        { id: "right", from: { x: span, y: 0 }, allowance, opening: free?.right },
        {
          id: "top",
          from: { x: span, y: length },
          allowance,
          opening: free?.top,
          ...(curved.includes("top") && {
            through: [{ x: middle, y: length }],
          }),
        },
        { id: "left", from: { x: 0, y: length }, allowance, opening: free?.left },
      ],
    }),
    limits: [
      {
        path: `${piece.id}.width`,
        value: span,
        above: 0,
        reason: "a strip has positive width",
      },
      ...garmentLimits(piece.id, params, ["length"], {
        above: 0,
        reason: "a strip has positive dimensions",
      }),
      ...garmentLimits(piece.id, params, ["allowance"], {
        minimum: 0,
        reason: "the cut encloses the stitch line",
      }),
    ],
  };
}
