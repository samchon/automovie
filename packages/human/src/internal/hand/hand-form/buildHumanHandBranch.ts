import type { IAutoMovieHumanArmPrior } from "@automovie/interface";

import { humanHandStarSample } from "../hand-star/humanHandStarSample";
import { HUMAN_HAND_VECTOR_TWO_PI } from "../hand-vector/HUMAN_HAND_VECTOR_TWO_PI";
import { humanHandVectorSoftMax } from "../hand-vector/humanHandVectorSoftMax";
import type { IHumanHandBranch } from "./IHumanHandBranch";
import { humanHandThenarRadius } from "./humanHandThenarRadius";

/** Cross a single projected palm star with the thenar and tabulate the union. */
export function buildHumanHandBranch(
  slice: readonly number[],
  thenar: IAutoMovieHumanArmPrior.IThenar,
): IHumanHandBranch {
  const radii: number = 720;
  const intervals: number = 4 * radii;
  function inside(b: number, c: number): number {
    return (
      ((b - thenar.b) / thenar.width) ** 2 +
      ((c - thenar.c) / thenar.depth) ** 2 -
      1
    );
  }
  const ends: number[] = [];
  // The outline samples every fourth endpoint of the same angular grid.
  const outline: [number, number][] = [];
  let endpoint: [number, number] = humanHandStarSample(slice, 0);
  let side: number = inside(endpoint[0], endpoint[1]);
  let from: number = 0;
  for (let i: number = 0; i < intervals; i++) {
    if (i % 4 === 0) outline.push(endpoint);
    const to: number = (HUMAN_HAND_VECTOR_TWO_PI * (i + 1)) / intervals;
    endpoint = humanHandStarSample(slice, to);
    const v: number = inside(endpoint[0], endpoint[1]);
    if (side * v <= 0) ends.push(from + (to - from) * (side / (side - v)));
    from = to;
    side = v;
  }
  if (ends.length !== 2)
    throw new Error("The thenar must cross the palm's ring twice");

  // Phase runs against the star's angle; the ring's arc inside the thenar is
  // the one between the crossings whose middle lies in the ellipse.
  const between: number = (ends[0]! + ends[1]!) / 2;
  const mid: [number, number] = humanHandStarSample(slice, between);
  const [enter, leave]: [number, number] =
    inside(mid[0], mid[1]) < 0
      ? [ends[1]!, ends[0]!]
      : [ends[0]! + HUMAN_HAND_VECTOR_TWO_PI, ends[1]!];
  // The chord between the crossings lies inside both curves, so near the
  // crossings each is one radius at an angle from its middle, and their soft
  // maximum gives the union one tangent. Each point takes that maximum along its
  // own ray: seen from here the long flat palm is not one radius, and far from
  // the thumb the ellipse is nowhere near it, so its skin stays as it is.
  const first: [number, number] = humanHandStarSample(slice, enter);
  const last: [number, number] = humanHandStarSample(slice, leave);
  const seat: [number, number] = [
    (first[0] + last[0]) / 2,
    (first[1] + last[1]) / 2,
  ];
  function palmRadius(phi: number): number {
    const dx: number = Math.cos(phi);
    const dy: number = Math.sin(phi);
    let most: number = 0;
    for (let i: number = 0; i < outline.length; i++) {
      const p: [number, number] = outline[i]!;
      const q: [number, number] = outline[(i + 1) % outline.length]!;
      const ex: number = q[0] - p[0];
      const ey: number = q[1] - p[1];
      const denominator: number = dx * ey - dy * ex;
      if (Math.abs(denominator) < 1e-12) continue;
      const r: number =
        ((p[0] - seat[0]) * ey - (p[1] - seat[1]) * ex) / denominator;
      const portion: number =
        ((p[0] - seat[0]) * dy - (p[1] - seat[1]) * dx) / denominator;
      if (r > 0 && portion >= 0 && portion <= 1) most = Math.max(most, r);
    }
    return most;
  }
  const ringRadii: number[] = Array.from(
    { length: radii },
    (_: unknown, i: number): number => {
      const phi: number = (HUMAN_HAND_VECTOR_TWO_PI * i) / radii;
      return humanHandVectorSoftMax(
        palmRadius(phi),
        humanHandThenarRadius(seat, thenar, phi),
        thenar.soft,
      );
    },
  );
  // Phase runs against the angle, so the thumb's arc sweeps from where the ring
  // enters the thenar to where it leaves, the long way out past the thumb.
  function angleOf(p: [number, number]): number {
    return Math.atan2(p[1] - seat[1], p[0] - seat[0]);
  }
  const fromAngle: number = angleOf(first);
  const toAngle: number = angleOf(last);
  const direct: number =
    (((toAngle -
      fromAngle) %
      HUMAN_HAND_VECTOR_TWO_PI) +
      HUMAN_HAND_VECTOR_TWO_PI) %
    HUMAN_HAND_VECTOR_TWO_PI;
  function middleOf(turned: number): number {
    return (
      humanHandThenarRadius(seat, thenar, fromAngle + turned / 2) -
      palmRadius(fromAngle + turned / 2)
    );
  }
  const turn: number =
    middleOf(direct) > middleOf(direct - HUMAN_HAND_VECTOR_TWO_PI)
      ? direct
      : direct - HUMAN_HAND_VECTOR_TWO_PI;
  return Object.freeze({
    enter,
    leave,
    first: Object.freeze(first),
    last: Object.freeze(last),
    seat: Object.freeze(seat),
    fromAngle,
    turn,
    radii: Object.freeze(ringRadii),
  });
}
