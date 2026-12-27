import type { ILevelPoint } from "./ILevelPoint";

/** Part of the squared size of the corners by which the rounding of a plane may leave them. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Prepare the greatest mean squared distance that parts of a weight on corners can have from the
 * place that they have in the mean.
 *
 * For parts `w` on corners `c` with the mean `p` it is `sum w |c|² - |p|²`. The greatest first sum is
 * the upper hull of the points `(c, |c|²)` over `p`, which is the least of the planes on which that
 * hull lies. The planes belong to the corners alone, so a place costs one product for each of them.
 *
 * @returns Reads it at a place within the corners. Where they lie on one line it is 0.
 */
export function prepareWeightSpread(
  corners: readonly ILevelPoint[],
): (
  place: ILevelPoint,
) => number {
  // About their middle the squares have the size of the support and lose nothing to its place.
  const middle: ILevelPoint = {
    x: corners.reduce((sum, { x }) => sum + x, 0) / corners.length,
    z: corners.reduce((sum, { z }) => sum + z, 0) / corners.length,
  };
  const lifted: readonly ILifted[] = corners.map(({ x, z }) => {
    const [u, v]: readonly [number, number] = [x - middle.x, z - middle.z];
    return { u, v, square: u * u + v * v };
  });
  const near: number = ROUNDING *
    Math.max(...lifted.map(({ square }) => square));
  const planes: IPlane[] = [];
  const missOf = (
    { along, across, up }: IPlane,
    { u, v, square }: ILifted,
  ): number => square -
    (along * u +
    across * v +
    up);
  for (const [i, a] of lifted.entries())
    for (const [j, b] of lifted.slice(i + 1).entries())
      for (const c of lifted.slice(i + j + 2)) {
        const whole: number = (b.u -
          a.u) * (c.v -
          a.v) -
          (b.v -
          a.v) * (c.u -
          a.u);
        if (whole === 0) continue;
        // Corners on one circle share their plane.
        if (
          planes.some((plane) => [a, b, c].every((one) => Math.abs(missOf(plane, one)) <= near))
        )
          continue;
        const [first, second]: readonly [number, number] = [
          b.square - a.square,
          c.square - a.square,
        ];
        const along: number = (first * (c.v -
          a.v) -
          second * (b.v -
          a.v)) /
          whole;
        const across: number = (second * (b.u -
          a.u) -
          first * (c.u -
          a.u)) /
          whole;
        const plane: IPlane = {
          along,
          across,
          up: a.square - along * a.u - across * a.v,
        };
        if (lifted.every((one) => missOf(plane, one) <= near))
          planes.push(plane);
      }
  if (planes.length === 0) return () => 0;
  return ({ x, z }) => {
    const [u, v]: readonly [number, number] = [x - middle.x, z - middle.z];
    let least: number = Infinity;
    for (const { along, across, up } of planes)
      least =
      Math.min(least, along * u + across * v + up);
    return Math.max(0, least - u * u - v * v);
  };
}

/** A corner about the middle of all, with the square of its distance. */
interface ILifted {
  readonly u: number;
  readonly v: number;
  readonly square: number;
}

/** Height `along u + across v + up` over the ground. */
interface IPlane {
  readonly along: number;
  readonly across: number;
  readonly up: number;
}
