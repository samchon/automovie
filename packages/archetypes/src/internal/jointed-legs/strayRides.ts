import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { IJointedBuild } from "./IJointedBuild";
import { jointedCarrier } from "./jointedCarrier";
import { jointedCopies } from "./jointedCopies";

/**
 * A row that no size can meet for each part that names a joint the build does not
 * have, so that the draw reports it. The model carries such a part by its root.
 *
 * @param build What the animal is made of.
 * @returns The rows for the draw; none for a sound build.
 */
export function strayRides(
  build: IJointedBuild,
): IAutoMovieModelConstraint<never>[] {
  const carrier = jointedCarrier(build);
  return [...build.bodies, ...build.limbs].flatMap((part) =>
    jointedCopies(part)
      .filter(({ prefix }) => carrier(part, prefix) === undefined)
      .map(({ prefix }) => ({
        terms: {},
        minimum: 1,
        reason: `${prefix}${part.id} rides ${part.rides}, which is no joint of the build.`,
      })),
  );
}
