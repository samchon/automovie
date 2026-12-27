import type { IAutoMovieVector3 } from "@automovie/interface";

import { perpendicularFrame } from "../rigid-transforms/perpendicularFrame";
import {
  add,
  addScaled,
  dot,
  length,
  normalize,
  subtract,
} from "../vectors/vector3";
import type { IStrapEnd } from "./IStrapEnd";
import type { IWrapSurroundings } from "./IWrapSurroundings";

/**
 * The way from one place to the next from which a strap is drawn tight: straight where
 * nothing is between them, else away from the parts, the shorter way round a ball that holds
 * them all, and down again. So it lies outside the parts and is on the side that the two
 * places face.
 *
 * @param undecided Hears that both ways round are as short, and that one was taken.
 */
export function startOver(
  from: IStrapEnd, to: IStrapEnd, around: IWrapSurroundings, radius: number, tolerance: number, undecided: () => void,
): IAutoMovieVector3[] {
  let free: boolean = true;
  around.meet(
    () => from.point,
    () => to.point,
    radius - tolerance,
    () => {
      free = false;
    },
  );
  if (free || !around.ball) return [from.point, to.point];
  const { centre } = around.ball;
  const reach: number = 1.05 * Math.max(around.ball.radius + radius,
    length(subtract(from.point, centre)), length(subtract(to.point, centre)));
  const first: IAutoMovieVector3 = leave(from);
  const last: IAutoMovieVector3 = leave(to);
  let turns: IAutoMovieVector3[] = [first, last];
  if (length(add(first, last)) * reach <= tolerance) {
    undecided();
    turns = [first, perpendicularFrame(first).u, last];
  }
  for (let i: number = 0; i < HALVINGS; ++i)
    turns =
      turns.flatMap((turn, at) => at === 0 ? [turn] : [normalize(add(turns[at - 1]!, turn)), turn]);
  return [
    from.point,
    ...turns.map((turn) => addScaled(centre, turn, reach)),
    to.point,
  ];

  /** Direction from the centre to where the way out of a place meets the ball. */
  function leave({ point, out }: IStrapEnd): IAutoMovieVector3 {
    const arm: IAutoMovieVector3 = subtract(point, centre);
    const along: number = dot(arm, out);
    return normalize(
      addScaled(
        arm,
        out,
        Math.sqrt(along * along + reach * reach - dot(arm, arm)) - along,
      ),
    );
  }
}

/** Halvings of the way round the ball. Sixteen stretches stay outside a ball of 0.99 of its radius. */
const HALVINGS: number = 4;
