import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { declarePanel } from "./declarePanel";

/**
 * Lower left at the chart origin.
 *
 * @param curved Ends that meet another strip at both corners to form a rim.
 *   Keep a midpoint between the seams so even an unsampled rim can bend around its support.
 */
export function declareStrip(
  params: G.IStrip,
  curved: readonly ("bottom" | "top")[] = [],
): G.IBlock {
  const { width, length, allowance, grain = {
    x: 0,
    y: 1,
  }, free, ...piece } = params;
  return {
    ...declarePanel({
      ...piece, grain,
      runs: [
        {
          id: "bottom", from: { x: 0, y: 0 }, allowance, opening: free?.bottom,
          ...(curved.includes("bottom") && { through: [{ x: width / 2, y: 0 }] }),
        },
        { id: "right", from: { x: width, y: 0 }, allowance, opening: free?.right },
        {
          id: "top", from: { x: width, y: length }, allowance, opening: free?.top,
          ...(curved.includes("top") && { through: [{ x: width / 2, y: length }] }),
        },
        { id: "left", from: { x: 0, y: length }, allowance, opening: free?.left },
      ],
    }),
    limits: [
      ...garmentLimits(piece.id, params, ["width", "length"], { above: 0, reason: "a strip has positive dimensions" }),
      ...garmentLimits(piece.id, params, ["allowance"], { minimum: 0, reason: "the cut encloses the stitch line" }),
    ],
  };
}
