import type {
  IAutoMovieProjectPhysicalSupportReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { add } from "../vectors/vector3";
import { length as lengthVector3 } from "../vectors/vector3";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function projectPhysicalSupportReach(
  input: IAutoMovieProjectPhysicalSupportReach.IInput,
): IAutoMovieProjectPhysicalSupportReach.IResult {
  /*
   * Bounded cyclic projection of a common root translation onto support-reach
   * balls. Each limb origin translates equally; support goals remain fixed. This
   * produces a kinematic seed, never teleports a simulated body. Convex
   * projection can exhaust its finite budget or meet incompatible balls; the
   * original residual remains observable and no goal is moved to hide it.
   */
  if (
    input.maximumTranslation < 0 ||
    input.iterations < 1 ||
    input.iterations > 64 ||
    input.tolerance < 0 ||
    input.supports.some(
      (support: (typeof input.supports)[number]): boolean =>
        support.radius <= 0,
    )
  )
    throw new Error("Invalid bounded support-reach projection");
  let translation: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (let iteration: number = 0; iteration < input.iterations; iteration++) {
    for (const support of input.supports) {
      const delta: IAutoMovieVector3 = subtract(
        support.target,
        add(support.origin, translation),
      );
      const distance: number = lengthVector3(delta);
      if (distance > support.radius)
        translation = add(
          translation,
          scale(delta, (distance - support.radius) / distance),
        );
      const length: number = lengthVector3(translation);
      if (length > input.maximumTranslation)
        translation = scale(
          translation,
          input.maximumTranslation / length,
        );
    }
    if (excess(translation) <= input.tolerance) break;
  }
  const maximumExcess: number = excess(translation);
  return {
    translation,
    maximumExcess,
    converged: maximumExcess <= input.tolerance,
  };

  /*
   * Re-evaluate every original ball after the entire sweep.
   */
  function excess(translation: IAutoMovieVector3): number {
    return Math.max(
      0,
      ...input.supports.map(
        (support: (typeof input.supports)[number]): number =>
          lengthVector3(
            subtract(
              support.target,
              add(support.origin, translation),
            ),
          ) - support.radius,
      ),
    );
  }
}
