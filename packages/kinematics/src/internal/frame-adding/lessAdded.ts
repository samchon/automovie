import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { IAddedLayer } from "./IAddedLayer";
import { sumAdded } from "./sumAdded";

/**
 * Take the additions out of a pose, in value and in rate.
 *
 * A way leads the stated movement, and the additions lie on it. So it goes to the pose without
 * them, and the sum of both meets the pose that was solved.
 *
 * @returns The same object when nothing is added there.
 */
export function lessAdded(
  added: Pick<IAddedLayer, "pieces" | "parts">,
  pose: IAutoMovieResolvedPose,
  second: number,
): IAutoMovieResolvedPose {
  const bodies: readonly IAutoMovieResolvedPose.IBody[] = pose.bodies.map(
    (one): IAutoMovieResolvedPose.IBody => {
      const sum: ReturnType<typeof sumAdded> = sumAdded(
        added,
        one.body,
        second,
        "left",
      );
      if (
        sum === null || [...sum.values, ...sum.rates].every((number) => number === 0)
      )
        return one;
      return {
        ...one,
        values: one.values.map(
          (value, coordinate) => value - sum.values[coordinate]!,
        ),
        rates: one.rates === null
          ? null
          : one.rates.map((rate, coordinate) => rate - sum.rates[coordinate]!),
      };
    },
  );
  return bodies.every((one, index) => one === pose.bodies[index])
    ? pose
    : { bodies };
}
