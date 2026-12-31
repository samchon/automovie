import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import type { ILoftSolidSketch } from "../../loft-solid/ILoftSolidSketch";

const { cos, sin } = AutoMovieGeometryMath;

/** List small lofts that differ in how their curves close, break and pass the points of a sketch. */
export function listTestLofts(detail: number): { readonly name: string; readonly sketch: ILoftSolidSketch }[] {
  const uneven: AutoMovieVector3Tuple[][] = [3, 4, 3.5, 5, 4].map((wide, i) =>
    Array.from({ length: 7 }, (_, j): AutoMovieVector3Tuple => {
      const turn: number = 2 * Math.PI * j / 7 + 0.2 * sin(j + i);
      return [wide * cos(turn) + 0.3 * i, 3 * i + 0.4 * cos(turn), 0.7 * wide * sin(turn)];
    }));
  const tips: Pick<ILoftSolidSketch, "start" | "end"> = { start: [0.5, -2, 0], end: [1, 14, 0] };
  /** Set points of a half plane about the upright axis. */
  const round = (share: number, points: readonly (readonly [far: number, height: number])[]): AutoMovieVector3Tuple[] =>
    points.map(([far, height]) => [far * cos(2 * Math.PI * share), height, far * sin(2 * Math.PI * share)]);
  return [
    { name: "an odd number of points under both tips", sketch: { detail, rows: uneven, ...tips } },
    { name: "one sketch between two tips", sketch: { detail, rows: [uneven[1]!], start: [0, 0, 0], end: [0.5, 7, 0] } },
    { name: "corners that cross the tips", sketch: { detail, rows: uneven, ...tips, corners: [0, 2, 3] } },
    { name: "lines that turn at one sketch", sketch: { detail, rows: uneven, ...tips, turns: [{ row: 2, points: [0, 1, 4] }] } },
    {
      name: "points that crowd at another place of every sketch",
      sketch: {
        detail, start: [0, -3, 0], end: [0, 11, 0],
        rows: [0, 1, 2].map((i) => Array.from({ length: 8 }, (_, j): AutoMovieVector3Tuple => {
          const turn: number = Math.PI * j / 4 + 0.6 * sin(Math.PI * (j + 2 * i) / 4);
          return [5 * cos(turn), 4 * i, 5 * sin(turn)];
        })),
      },
    },
    {
      name: "a ring",
      sketch: {
        detail,
        rows: Array.from({ length: 6 }, (_, i) => round(i / 6, Array.from({ length: 5 }, (__, j) =>
          [9 + (3 + (i % 2) / 2) * cos(2 * Math.PI * j / 5), 2 * sin(2 * Math.PI * j / 5)] as const))),
      },
    },
    {
      name: "a ring about one shared point",
      sketch: { detail, corners: [0], rows: Array.from({ length: 6 }, (_, i) => round(i / 6, [[0, 0], [2, -1.5], [4, 0], [2, 1.5]])) },
    },
    {
      name: "a frame of flat sides that thins to a ridge",
      sketch: {
        detail, corners: [0, 1, 2, 3], turns: [0, 1, 2, 3].map((row) => ({ row, points: [0, 1, 2, 3] })),
        rows: [4, 4, 0, 4].map((wide, i) => round(i / 4, [[10, 0], [10 + wide, 0], [10 + wide, 10], [10, 10]])),
      },
    },
  ];
}
