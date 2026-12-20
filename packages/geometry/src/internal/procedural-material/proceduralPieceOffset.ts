import { hashFnv1a32 } from "../counter-random/hashFnv1a32";
import { pcg3d } from "./pcg3d";

export function proceduralPieceOffset(
  seed: number,
  id: string,
  scale: number,
): [number, number, number] {
  const words: [number, number, number] = pcg3d(seed, hashFnv1a32(id), 48);
  const span: number = 64 * scale;
  return [
    (words[0] / 4294967296) * span,
    (words[1] / 4294967296) * span,
    (words[2] / 4294967296) * span,
  ];
}
