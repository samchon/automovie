import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHeading } from "./IHeading";

/** Steps in each piece of the way. One cubic turns little within an eighth of it. */
const STEPS = 8;

/**
 * Carry an upright axis along a way without any turn about the direction of travel.
 *
 * Each step reflects the axis in the plane between both places and again in the one between
 * both directions, which misses the least turn by the fourth power of the step. The way is
 * walked once, in equal steps of each of its pieces. What is left between the carried axis
 * and the one that the way asks for behind the stretch is spread over its metres, with no
 * turn at either end.
 *
 * @param head Where the way goes at a parameter.
 * @param knots Parameters of both ends of the stretch and of the knots between them, from
 *   the end at which the axis is known. They may fall.
 * @param goal The axis at the other end, or `null` when nothing is asked there.
 * @returns The axis at any parameter of the stretch.
 */
export function carryUpright(
  head: (at: number) => IHeading,
  knots: readonly number[],
  start: IAutoMovieVector3,
  goal: IAutoMovieVector3 | null,
): (at: number) => IAutoMovieVector3 {
  const V = AutoMovieGeometryVector3;
  const reflect = (
    one: IAutoMovieVector3,
    across: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const square: number = V.dot(across, across);
    return square === 0
      ? one
      : V.addScaled(one, across, (-2 * V.dot(across, one)) / square);
  };
  const step = (before: IStep, at: number): IStep => {
    const heading: IHeading = head(at);
    const way: IAutoMovieVector3 = V.subtract(
      heading.place,
      before.heading.place,
    );
    const [upright, ahead] = [before.upright, before.heading.ahead].map((one) =>
      reflect(one, way),
    );
    return {
      at,
      heading,
      metres: before.metres + V.length(way),
      upright: across(
        reflect(upright!, V.subtract(heading.ahead, ahead!)),
        heading.ahead,
      ),
    };
  };
  const steps: IStep[] = [
    { at: knots[0]!, heading: head(knots[0]!), upright: start, metres: 0 },
  ];
  knots.slice(1).forEach((to, piece) => {
    const from: number = knots[piece]!;
    for (let index: number = 1; index <= STEPS; ++index)
      steps.push(step(steps.at(-1)!, index === STEPS ? to : from + ((to - from) * index) / STEPS));
  });
  const last: IStep = steps.at(-1)!;
  const left: number = goal
    ? turnAbout(last.upright, goal, last.heading.ahead)
    : 0;
  const sign: number = Math.sign(last.at - knots[0]!);
  return (at) => {
    let index: number = steps.length - 1;
    while (index > 0 && sign * (at - steps[index]!.at) < 0) --index;
    const near: IStep = steps[index]!;
    const spot: IStep = near.at === at ? near : step(near, at);
    const share: number = last.metres === 0
      ? 0
      : Math.min(1, spot.metres / last.metres);
    const angle: number = AutoMovieGeometryMath.radians(
      left * share * share * (3 - 2 * share),
    );
    return V.add(
      V.scale(spot.upright, AutoMovieGeometryMath.cos(angle)),
      V.scale(
        V.cross(spot.heading.ahead, spot.upright),
        AutoMovieGeometryMath.sin(angle),
      ),
    );
  };

  /** The part of an axis across a direction, as a unit vector. */
  function across(
    one: IAutoMovieVector3,
    ahead: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return V.normalize(V.addScaled(one, ahead, -V.dot(one, ahead)));
  }

  /** Degrees from one axis to another about a direction across both. */
  function turnAbout(
    one: IAutoMovieVector3,
    other: IAutoMovieVector3,
    ahead: IAutoMovieVector3,
  ): number {
    return AutoMovieGeometryMath.degrees(
      AutoMovieGeometryMath.atan2(
        V.dot(V.cross(one, other), ahead),
        V.dot(one, other),
      ),
    );
  }
}

/** The upright axis at one step, with the metres to it. */
interface IStep {
  readonly at: number;
  readonly heading: IHeading;
  readonly upright: IAutoMovieVector3;
  readonly metres: number;
}
