import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Put a point between each two neighbours of a closed outline, on the cubic through the two on either side.
 *
 * The outline was read in even steps of its direction. On a round of radius `r` that turns by `a` from point to point a middle lies
 * within `3 / 128 * r * a^4` of it. Where the round changes from one step to the next, as at a corner, the cubic leaves the outline by up
 * to a sixteenth of the third difference, and past the tolerance the outline itself is read there.
 *
 * @reference Dubuc (1986), "Interpolation through an iterative scheme", J Math Anal Appl 114:185-204.
 * @param ring Points of the outline in its order, the last beside the first.
 * @param read The outline at a middle, whose index counts in the doubled ring.
 */
export function doubleHumanRing(ring: readonly IPoint[], read: (index: number) => IPoint): readonly IPoint[] {
  const at = (index: number): IPoint => ring[(index + ring.length) % ring.length]!;
  return ring.flatMap((point, i) => {
    const [before, next, after]: IPoint[] = [at(i - 1), at(i + 1), at(i + 2)];
    const middle = (axis: 0 | 1): number => (9 * (point[axis] + next![axis]) - before![axis] - after![axis]) / 16;
    const third = (axis: 0 | 1): number => after![axis] - before![axis] - 3 * (next![axis] - point[axis]);
    return [
      point,
      AutoMovieGeometryMath.hypot(third(0), third(1)) > 16 * TOLERANCE ? read(2 * i + 1) : [middle(0), middle(1)],
    ];
  });
}

/** Way in millimetres by which a middle may leave the outline, a fifth of what the skin is drawn to. */
const TOLERANCE: number = 0.02;

type IPoint = readonly [left: number, ahead: number];
