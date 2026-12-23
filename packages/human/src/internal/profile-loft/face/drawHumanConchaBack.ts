import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanEar } from "./IHumanEar";

const DETAIL: number = 1.9;
const SKETCHES: number = 16;
/** Skin and cartilage round the bowl: behind it with the fold of the antihelix, under its floor, and past its lower and upper end. Millimetres. */
const BEHIND: number = 6.5;
const UNDER: number = 2.4;
const BELOW: number = 4.5;
const ABOVE: number = 9;
/** Depth to which it stands in the head, and how far its top stays under the skin of the auricle, in millimetres. */
const DEEP: number = 14;
const COVER: number = 1.8;
/** Exponent of its rounded corners. */
const SQUARE: number = 4;
const POINTS: number = 20;

/**
 * Draw the back of the left concha: the bulge that carries the auricle on the
 * head. It follows the bowl at the thickness of its wall and ends under the skin
 * of the auricle.
 */
export function drawHumanConchaBack({ face, concha: { from, to, walls, floor }, place }: IHumanEar): AutoMovieGeometryLoftAssembly.ISketch {
  const section = (turn: number): { up: number; front: number; back: number; low: number } => {
    const share: number = (1 - Math.cos(turn)) / 2;
    const inner: number = from + share * (to - from);
    const up: number = from - BELOW + share * (to - from + BELOW + ABOVE);
    const [front, behind] = walls(inner);
    const back: number = behind + BEHIND * Math.sqrt(Math.sin(turn));
    return { up, front, back, low: Math.min(-DEEP, floor(front, inner) - UNDER) };
  };
  const rows: AutoMovieVector3Tuple[][] = Array.from({ length: SKETCHES }, (_, i) => {
    const { up, front, back, low } = section(Math.PI * (i + 1) / (SKETCHES + 1));
    return Array.from({ length: POINTS }, (__, j) => {
      const angle: number = 2 * Math.PI * (j + 0.5) / POINTS;
      const round = (value: number): number => (1 + Math.sign(value) * Math.abs(value) ** (2 / SQUARE)) / 2;
      const across: number = front + round(Math.cos(angle)) * (back - front);
      return place(across, up, low + round(Math.sin(angle)) * (face(across, up) - COVER - low));
    });
  });
  const end = (turn: number): AutoMovieVector3Tuple => {
    const { up, front, back, low } = section(turn);
    const middle: number = (front + back) / 2;
    return place(middle, up, (low + face(middle, up) - COVER) / 2);
  };
  return { detail: DETAIL, rows, start: end(0), end: end(Math.PI) };
}
