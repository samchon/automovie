import type { IAutoMovieResolvedCoordinate, IAutoMovieResolvedRig, IAutoMovieVector3 } from "@automovie/interface";

import type { ISweptLinks } from "../tree-sweep/ISweptLinks";
import type { ReachStep } from "./ReachStep";

const RADIAN: number = Math.PI / 180;

/** The movements of one joint from the parent to the child, and the turn they give at most. */
interface IReachJoint {
  readonly steps: readonly ReachStep[];
  readonly turn: number;
}

/**
 * Read what the joint of a link can do.
 *
 * A swing `s` that rests at `s0` turns by at most `|s| + |s0|` from there, and a border of
 * unlike half-angles is nowhere farther than at the greatest of them.
 *
 * @param swept The body with every free coordinate at rest and all others at their values.
 * @param values Those values.
 */
export function readReachJoint(
  { links, coordinates }: IAutoMovieResolvedRig,
  link: number,
  { frames, turns, shifts }: ISweptLinks,
  values: Float64Array,
  free: ReadonlySet<number> | null,
): IReachJoint {
  const { first, count } = links[link]!;
  const steps: ReachStep[] = [];
  let turn: number = 0;
  const may = (coordinate: number): boolean => free === null || free.has(coordinate);
  const direction = (of: Float64Array, coordinate: number): IAutoMovieVector3 => {
    const at: number = 3 * (6 + coordinate);
    return { x: of[at]!, y: of[at + 1]!, z: of[at + 2]! };
  };
  let centre: IAutoMovieVector3 = { x: frames[7 * link]!, y: frames[7 * link + 1]!, z: frames[7 * link + 2]! };
  for (let coordinate: number = first + count - 1; coordinate >= Math.max(first, 0); --coordinate) {
    const one: IAutoMovieResolvedCoordinate = coordinates[coordinate]!;
    const { motion, least, most, rest } = one;
    if (motion === "slide") {
      const way: IAutoMovieVector3 = direction(shifts, coordinate);
      if (may(coordinate)) steps.unshift({ type: "slide", direction: way, least: least - rest, most: most - rest });
      const value: number = values[coordinate]!;
      centre = { x: centre.x - value * way.x, y: centre.y - value * way.y, z: centre.z - value * way.z };
    } else if (motion === "swing-y") {
      // Both components of a swing are one movement, so the first one is read with the second.
      const pair: readonly number[] = [coordinate - 1, coordinate];
      const farthest: readonly number[] = pair.map((index: number): number => {
        const bound = coordinates[index]!;
        return may(index) ? Math.max(Math.abs(bound.least), Math.abs(bound.most)) : Math.abs(values[index]!);
      });
      const moves: boolean = pair.some(may);
      const rests: number = Math.hypot(...pair.map((index: number): number => coordinates[index]!.rest));
      const greatest: number = RADIAN * (rests + (pair.every(may) ? Math.max(...farthest) : Math.hypot(...farthest)));
      turn += moves ? greatest : RADIAN * Math.hypot(...pair.map((index: number): number => values[index]! - coordinates[index]!.rest));
      if (moves) steps.unshift({ type: "swing", centre, most: greatest });
    } else if (motion !== "swing-x") {
      turn += RADIAN * (may(coordinate) ? Math.max(rest - least, most - rest) : Math.abs(values[coordinate]! - rest));
      if (may(coordinate))
        steps.unshift({ type: "hinge", centre, axis: direction(turns, coordinate), least: RADIAN * (least - rest), most: RADIAN * (most - rest) });
    }
  }
  return { steps, turn };
}
