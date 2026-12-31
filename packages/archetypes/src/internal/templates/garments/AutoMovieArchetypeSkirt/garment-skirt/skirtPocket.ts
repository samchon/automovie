import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";

/** The pocket of one quarter between the points of `skirtPockets`, named as those of trousers. */
export function skirtPocket(
  depth: number,
  allowance: number,
  { gap, plies }: Pick<AutoMovieArchetypeGarmentPiece.IPocket, "gap" | "plies">,
  face: "front" | "back",
  side: "left" | "right",
): AutoMovieArchetypeGarmentPiece.IPocket & { readonly depth: number } {
  const at = (id: string): string => `${side}.${id}`;
  const [outer, inner, ...corners]: readonly string[] = (
    face === "front"
      ? ["pocketEnd", "pocketTop", "pocketBag", "pocketInnerLow", "pocketOuterLow"]
      : ["pocketOuter", "pocketInner", "pocketInnerLow", "pocketOuterLow"]
  ).map(at);
  // A mouth keeps its bag to the left, so it runs the other way on the half of the
  // chart with negative `X`.
  const plus: boolean = (face === "front") === (side === "left");
  const around: readonly string[] = plus ? corners : [...corners].reverse();
  return {
    id: `${face}${side === "left" ? "Left" : "Right"}Pocket`,
    mouth: plus ? [outer!, inner!] : [inner!, outer!],
    corners: around,
    sewn: around.map((corner) =>
      corner.endsWith("Low") ? `${corner.slice(0, -3)}Sewn` : corner,
    ),
    depth,
    allowance,
    gap,
    plies,
    stand: GARMENT_STAND.bag.bottoms[face],
  };
}
