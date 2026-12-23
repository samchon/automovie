import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanEar } from "./IHumanEar";

const DETAIL: number = 1.2;
const SKETCHES: number = 18;
/** Points of the floor as shares of the way from wall to wall, and how far each lies over it, in millimetres. */
const FLOOR: readonly (readonly [across: number, over: number])[] =
  [[0, 2], [0.04, 0.7], [0.14, 0.1], [0.32, 0], [0.5, 0], [0.68, 0], [0.86, 0.1], [0.96, 0.7], [1, 2]];
/** The bowl is open this far over the skin of the auricle, in millimetres. */
const OPEN: number = 4;

/** Draw the hollow of the left ear's concha in sketches across the long axis of the ear. */
export function drawHumanConcha({ face, concha: { from, to, walls, floor }, place }: IHumanEar): AutoMovieGeometryLoftAssembly.ISketch {
  const rows: AutoMovieVector3Tuple[][] = Array.from({ length: SKETCHES }, (_, i) => {
    const up: number = from + (1 - Math.cos(Math.PI * (i + 1) / (SKETCHES + 1))) / 2 * (to - from);
    const [front, back] = walls(up);
    const at = (across: number): number => front + across * (back - front);
    const wall = (across: 0 | 1): AutoMovieVector3Tuple[] => {
      const [low, high] = [floor(at(across), up) + 2, Math.max(face(at(across), up), floor(at(across), up)) + OPEN];
      return [0.35, 0.7, 1].map((share) => place(at(across), up, low + share * (high - low)));
    };
    const over: number = Math.max(face(back, up), face(front, up)) + OPEN;
    return [
      ...FLOOR.map(([across, rise]) => place(at(across), up, floor(at(across), up) + rise)),
      ...wall(1), place(at(0.75), up, over), place(at(0.5), up, over), place(at(0.25), up, over), ...wall(0).reverse(),
    ];
  });
  const end = (up: number): AutoMovieVector3Tuple => {
    const [front, back] = walls(up);
    const middle: number = (front + back) / 2;
    return place(middle, up, face(middle, up) + OPEN / 2);
  };
  return { detail: DETAIL, rows, start: end(from), end: end(to) };
}
