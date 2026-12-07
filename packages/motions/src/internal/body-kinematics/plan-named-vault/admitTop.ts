import type { ITop as IPlanNamedVaultTop } from "./ITop";
import { refusal as crossingSurfaceRefusal } from "../../terrain/crossing-surface/refusal";

/**
 * Require a top ahead within a leg length and below half the hip height.
 */
export function admitTop(deck: IPlanNamedVaultTop, hip: number, id: string): void {
  if (
    deck.near <= 0 ||
    deck.near > hip ||
    deck.height <= 0 ||
    deck.height > 0.5 * hip
  )
    throw crossingSurfaceRefusal(
      "over.point",
      id,
      "the raised support is outside the hand-and-foot crossing range",
    );
}
