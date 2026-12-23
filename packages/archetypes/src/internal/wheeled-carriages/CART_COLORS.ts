/**
 * The paints and materials of the drawn carriers' parts, by name: iron, bare
 * wood, the body's paint, the cloth, and the coach's darker paint.
 */
export const CART_COLORS: Readonly<
  Record<"metal" | "wood" | "paint" | "cloth" | "coachPaint", string>
> = {
  metal: "#55595f",
  wood: "#8b6a43",
  paint: "#2f4f3f",
  cloth: "#6b2f2f",
  coachPaint: "#2f2f3f",
};
