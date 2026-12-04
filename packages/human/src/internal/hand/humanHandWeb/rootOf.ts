import type { AutoMovieVector3Tuple, IAutoMovieHumanHandWeb } from "@automovie/interface";
import { AutoMovieHumanHandVector } from "../../../generation/AutoMovieHumanHandVector";

export function rootOf(
  order: number,
  arcs: IAutoMovieHumanHandWeb.RootOfArcs,
  read: IAutoMovieHumanHandWeb.RootOfRead,
): AutoMovieVector3Tuple[] {
  function span([from, to]: [number, number]): number {
    return to >= from
      ? to - from
      : to + AutoMovieHumanHandVector.TWO_PI - from;
  }
  const points: AutoMovieVector3Tuple[] = [];
  arcs.forEach((arc: [number, number], i: number): void => {
    const next: [number, number] = arcs[(i + 1) % arcs.length]!;
    const share: number = Math.max(4, Math.round(order / (2 * arcs.length)));
    for (let j: number = 0; j < share; j++)
      points.push(read(arc[0] + (span(arc) * j) / share));
    const from: AutoMovieVector3Tuple = read(arc[0] + span(arc));
    const to: AutoMovieVector3Tuple = read(next[0]);
    for (let j: number = 0; j < 3; j++) {
      const f: number = j / 3;
      points.push([
        from[0] + f * (to[0] - from[0]),
        from[1] + f * (to[1] - from[1]),
        from[2] + f * (to[2] - from[2]),
      ]);
    }
  });
  return points;
}
