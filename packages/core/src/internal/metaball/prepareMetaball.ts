import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieMetaball,
} from "@automovie/interface";

import type { AutoMovieCoreMetaball } from "../../geometry/AutoMovieCoreMetaball";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMetaballSupport } from "./IMetaballSupport";
import { extractMetaball } from "./extractMetaball";
import { sampleMetaball } from "./sampleMetaball";

/** Build the shared median hierarchy once, with an ID tie-break for equal centres. */
export function prepareMetaball(
  model: IAutoMovieMetaball,
): AutoMovieCoreMetaball.IPrepared {
  if (model.version !== 1)
    throw new RangeError("Unsupported metaball version.");
  const balls: IAutoMovieMetaball.IBall[] = model.balls.slice().sort(
    (a, b): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  let peak: number = 0;
  let slope: number = 0;
  const supports: IMetaballSupport[] = balls.map(
    ({ id, center, radius, strength }, index): IMetaballSupport => {
      if (id.trim().length === 0 || balls[index - 1]?.id === id)
        throw new RangeError("Metaball IDs must be nonblank and unique.");
      // The largest possible derivative component is bounded by 6w/R.
      peak += strength;
      slope += 6 * (strength / radius);
      if (
        !(radius > 0 && radius <= Number.MAX_VALUE && strength > 0) ||
        !(peak <= Number.MAX_VALUE && slope <= Number.MAX_VALUE) ||
        !center.every((x: number): boolean => Math.abs(x) + radius <= Number.MAX_VALUE)
      )
        throw new RangeError("Metaball support or density is outside the field domain.");
      return {
        centre: [...center],
        low: center.map((x: number): number => x - radius),
        high: center.map((x: number): number => x + radius),
        radius,
        strength,
      };
    },
  );
  const root: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
    buildMeshQueryHierarchy(supports);
  return {
    sample(point: Readonly<AutoMovieVector3Tuple>): AutoMovieCoreMetaball.ISample {
      if (!point.every((x: number): boolean => Math.abs(x) <= Number.MAX_VALUE))
        throw new RangeError("Metaball point must have finite coordinates.");
      return sampleMetaball(root, point);
    },
    extract: (options: AutoMovieCoreMetaball.IOptions) =>
      extractMetaball(root, supports, options),
  };
}
