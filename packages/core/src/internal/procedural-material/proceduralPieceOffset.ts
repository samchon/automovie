import { pcg3d } from "./pcg3d";

export function proceduralPieceOffset(
  seed: number,
  id: string,
  scale: number,
): [number, number, number] {
  let hash: number = 2166136261;
  for (let index: number = 0; index < id.length; ++index)
    hash = Math.imul(hash ^ id.charCodeAt(index), 16777619) >>> 0;
  const words: [number, number, number] = pcg3d(seed, hash, 48);
  const span: number = 64 * scale;
  return [
    (words[0] / 4294967296) * span,
    (words[1] / 4294967296) * span,
    (words[2] / 4294967296) * span,
  ];
}
