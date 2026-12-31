import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IJointedBuild } from "./IJointedBuild";
import type { jointedCarrier } from "./jointedCarrier";
import { jointedCopies } from "./jointedCopies";

/** Keep each requested carrier, including a name with no matching attachment in the build. */
export function jointReferences(
  build: IAutoMovieModelDeclaration.IBind<IJointedBuild, never>,
  carrier: ReturnType<typeof jointedCarrier>,
): NonNullable<IAutoMovieModelDeclaration["jointReferences"]> {
  return [...build.bodies, ...build.limbs].flatMap((part) => {
    const { rides } = part;
    if (rides === undefined) return [];
    return jointedCopies(part).map(({ prefix }) => ({
      part: prefix + part.id,
      joint: carrier(part, prefix) ?? rides,
    }));
  });
}
