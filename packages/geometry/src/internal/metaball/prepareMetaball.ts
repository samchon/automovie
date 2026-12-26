import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieMetaball,
} from "@automovie/interface";

import type { AutoMovieGeometryMetaball } from "../../geometry/surface/AutoMovieGeometryMetaball";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMetaballSupport } from "./IMetaballSupport";
import { evaluateMetaball } from "./evaluateMetaball";
import { extractMetaball } from "./extractMetaball";
import { sampleMetaball } from "./sampleMetaball";

/** Build the shared median hierarchy once, with an ID tie-break for equal centres. */
export function prepareMetaball(
  model: IAutoMovieMetaball,
): AutoMovieGeometryMetaball.IPrepared {
  const balls: IAutoMovieMetaball.IBall[] = model.balls.slice().sort(
    (a, b): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  let peak: number = 0;
  let slope: number = 0;
  const supports: IMetaballSupport[] = balls.map(
    ({ id, center, radius, strength }, index): IMetaballSupport => {
      if (id.trim().length === 0 || balls[index - 1]?.id === id)
        throw new RangeError("Metaball IDs must be nonblank and unique.");
      if (
        !Number.isFinite(radius) ||
        radius <= 0 ||
        !Number.isFinite(strength) ||
        strength <= 0
      )
        throw new RangeError("Metaball radius and strength must be positive.");
      // The largest possible derivative component is bounded by 6w/R.
      peak += strength;
      const derivative: number = -6 * (strength / radius);
      slope -= derivative;
      // Accumulated peak density, slope bound, or padded support center can overflow binary64.
      if (
        !Number.isFinite(peak) ||
        !Number.isFinite(slope) ||
        center.some(
          (x: number): boolean => !Number.isFinite(Math.abs(x) + radius),
        )
      )
        throw new RangeError("Metaball support or density is outside the field domain.");
      return {
        centre: [...center],
        low: center.map((x: number): number => x - radius),
        high: center.map((x: number): number => x + radius),
        radius,
        strength,
        derivative,
      };
    },
  );
  const root: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
    buildMeshQueryHierarchy(supports);
  return {
    density(point: Readonly<AutoMovieVector3Tuple>): number {
      return evaluateMetaball(root, point);
    },
    sample(
      point: Readonly<AutoMovieVector3Tuple>,
    ): AutoMovieGeometryMetaball.ISample {
      return sampleMetaball(root, point);
    },
    extract: (options: AutoMovieGeometryMetaball.IOptions) =>
      extractMetaball(root, supports, options),
  };
}
