import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import { prepareHumanArmKnotBasis } from "./prepareHumanArmKnotBasis";

/**
 * Prepare an arm's position, velocity and acceleration on its knots'
 * quintics.
 *
 * The knots' own rates carry exactly onto other knots.
 *
 * @param knots The knots' seconds.
 * @param x The arm's coordinates at each knot.
 * @param velocities Its velocity at each knot.
 * @param accelerations Its acceleration at each knot.
 * @returns The reader of its position, velocity and acceleration at a
 *   second.
 */
export function prepareReadHumanArmKnotPosition(
  knots: readonly number[],
  x: readonly (readonly number[])[],
  velocities: readonly (readonly number[])[],
  accelerations: readonly (readonly number[])[],
): (t: number) => [number[], number[], number[]] {
  const segmentAt: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      knots.length,
      (index: number): number => knots[index]!,
      "next",
    );
  const position: ReturnType<typeof prepareHumanArmKnotBasis> = prepareHumanArmKnotBasis(
    0,
  );
  const velocity: ReturnType<typeof prepareHumanArmKnotBasis> = prepareHumanArmKnotBasis(
    1,
  );
  const acceleration: ReturnType<typeof prepareHumanArmKnotBasis> = prepareHumanArmKnotBasis(
    2,
  );
  return (t: number): [number[], number[], number[]] => {
    const i: number = segmentAt(t);
    const h: number = knots[i + 1]! - knots[i]!;
    const u: number = Math.min(1, Math.max(0, (t - knots[i]!) / h));
    function read(w: readonly number[], order: number): number[] {
      const scale: number = h ** -order;
      return x[i]!.map(
        (_: number, d: number): number =>
          scale *
          (w[0]! * x[i]![d]! +
            w[1]! * h * velocities[i]![d]! +
            w[2]! * h * h * accelerations[i]![d]! +
            w[3]! * x[i + 1]![d]! +
            w[4]! * h * velocities[i + 1]![d]! +
            w[5]! * h * h * accelerations[i + 1]![d]!),
      );
    }
    return [
      read(position(u), 0),
      read(velocity(u), 1),
      read(acceleration(u), 2),
    ];
  };
}
