import type { AutoMovieEnvironmentFixture } from "../../../index";
import { plainBox } from "../../../internal/test/place-changes/plainBox";

/** Freestanding volumes for the house, in metres relative to each room centre. */
function piece(
  id: string, size: readonly [number, number, number], x: number, z: number,
): AutoMovieEnvironmentFixture.IProps {
  return { id, model: plainBox(size), relation: { type: "at", at: { x, z } } };
}

export const ROOM_INPUTS = {
  living: [
    piece("sofa", [1.8, 0.8, 0.8], 0.5, -1.7),
    piece("coffee", [1, 0.43, 0.55], 0.5, -0.55),
    piece("bookcase", [1.3, 1.9, 0.35], 0.5, 2),
  ],
  kitchen: [
    piece("counter", [1.8, 0.9, 0.6], 0.5, 1.4),
    piece("cabinet", [0.8, 1.8, 0.6], 2, 1.4),
    piece("island", [1.2, 0.9, 0.65], 0.5, -0.6),
  ],
  bedroom: [
    piece("bed", [1.5, 0.5, 2], 0.4, -1.2),
    piece("chest", [0.7, 0.8, 0.45], 2, 1.8),
    piece("nightstand", [0.5, 0.6, 0.5], 1.7, -1.8),
  ],
  office: [
    piece("desk", [1.3, 0.74, 0.7], 0.6, -1.3),
    piece("seat", [0.55, 0.85, 0.55], 0.6, -0.4),
    piece("cabinet", [1, 1.1, 0.45], 1.6, 1.45),
  ],
};
