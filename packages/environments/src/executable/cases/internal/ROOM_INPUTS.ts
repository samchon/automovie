import type { AutoMovieEnvironmentFixture } from "../../../index";
import { plainBox } from "../../../internal/test/place-changes/plainBox";

function piece(
  id: string,
  size: readonly [number, number, number],
  relation: AutoMovieEnvironmentFixture.IProps["relation"],
): AutoMovieEnvironmentFixture.IProps {
  return { id, model: plainBox(size), relation };
}

export const ROOM_INPUTS = {
  living: [
    piece("sofa", [1.8, 0.8, 0.8], { type: "wall", wall: "-z" }),
    piece("coffee", [1, 0.43, 0.55], { type: "beside", piece: "sofa", side: "front", gap: 0.5 }),
    piece("bookcase", [1.3, 1.9, 0.35], { type: "wall", wall: "+z" }),
  ],
  kitchen: [
    piece("counter", [1.8, 0.9, 0.6], { type: "wall", wall: "+z" }),
    piece("cabinet", [0.8, 1.8, 0.6], { type: "next", piece: "counter", gap: 0.2 }),
    piece("island", [1.2, 0.9, 0.65], { type: "beside", piece: "counter", side: "front", gap: 1.1 }),
    piece("tray", [0.4, 0.04, 0.3], { type: "on", piece: "counter", site: "top" }),
  ],
  bedroom: [
    piece("bed", [1.5, 0.5, 2], { type: "wall", wall: "-z" }),
    piece("chest", [0.7, 0.8, 0.45], { type: "wall", wall: "+z" }),
    piece("nightstand", [0.5, 0.6, 0.5], { type: "next", piece: "bed", gap: 0.3 }),
  ],
  office: [
    piece("desk", [1.3, 0.74, 0.7], { type: "wall", wall: "-z" }),
    piece("seat", [0.55, 0.85, 0.55], { type: "beside", piece: "desk", side: "front", gap: 0.3, faces: "toward" }),
    piece("cabinet", [1, 1.1, 0.45], { type: "wall", wall: "+z" }),
  ],
};
