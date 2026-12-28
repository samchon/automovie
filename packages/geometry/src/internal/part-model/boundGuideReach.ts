import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, distance, dot, length, subtract } from "../vectors/vector3";
import type { IGuideStep } from "./IGuideStep";

/** Rounds in which the point of every line moves once to where the chain is shortest. */
const ROUNDS: number = 32;

/**
 * Bound the distance of two points that a way of joints carries by the length of a chain.
 *
 * A turn moves no point of its own line, so a chain from end to end over one point of each
 * line keeps its lengths in every pose, and the ends are never farther apart than it is long.
 * At its shortest it meets and leaves each line at one angle, so turns that are free lay it
 * straight, and the bound is then the greatest distance itself.
 *
 * @param steps Folded steps from `from` to `to`.
 * @param enough Length below which no shorter chain is looked for.
 */
export function boundGuideReach(
  steps: readonly IGuideStep[],
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  enough: number,
): number {
  const lines: IGuideStep[] = [];
  const slides: IGuideStep[][] = [[]];
  for (const step of steps)
    if (step.turns) {
      lines.push(step);
      slides.push([]);
    } else slides.at(-1)!.push(step);
  // The points of the chain, with both ends.
  const points: IAutoMovieVector3[] = [from, ...lines.map(({ origin }) => origin), to];
  let shortest: number = Infinity;
  for (let round: number = 0; ; ++round) {
    let long: number = 0;
    // What the slides after each point add to the next one where they part both the most.
    const shifts: IAutoMovieVector3[] = [];
    for (const [i, row] of slides.entries()) {
      let way: IAutoMovieVector3 = subtract(points[i + 1]!, points[i]!);
      let shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const { axis, range: [least, most] } of row) {
        // Slides that stand side by side add their halves, whatever their directions are.
        if (row.length > 1) {
          way = addScaled(way, axis, (least + most) / 2);
          shift = addScaled(shift, axis, (least + most) / 2);
          long += (most - least) / 2;
          continue;
        }
        // Since |axis| = 1, |way + s*axis|^2 = |way|^2 - (way·axis)^2 + (way·axis + s)^2.
        const along: number = dot(way, axis);
        const end: number =
          Math.abs(along + least) > Math.abs(along + most) ? least : most;
        way = addScaled(way, axis, end);
        shift = addScaled(shift, axis, end);
      }
      long += length(way);
      shifts.push(shift);
    }
    const gain: number = shortest - long;
    if (gain > 0) shortest = long;
    if (shortest <= enough || lines.length === 0 || round === ROUNDS || gain <= shortest * Number.EPSILON)
      return shortest;
    for (const [i, line] of lines.entries())
      points[i + 1] = nearestOver(
        line,
        subtract(points[i]!, shifts[i]!),
        addScaled(points[i + 2]!, shifts[i + 1]!, 1),
      );
  }
}

/** The point of a line over which the way from `a` to `b` is shortest. */
function nearestOver(
  { origin, axis }: IGuideStep,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 {
  const [alongA, alongB]: readonly [number, number] = [
    dot(axis, subtract(a, origin)),
    dot(axis, subtract(b, origin)),
  ];
  const offA: number = distance(a, addScaled(origin, axis, alongA));
  const offB: number = distance(b, addScaled(origin, axis, alongB));
  const off: number = offA + offB;
  return addScaled(origin, axis, off === 0 ? alongA : (alongA * offB + alongB * offA) / off);
}
