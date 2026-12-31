import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieMetaball,
} from "@automovie/interface";

import type { AutoMovieGeometryMetaball } from "../../geometry/surface/AutoMovieGeometryMetaball";
import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import { upperSum } from "../shape-separation/upperSum";
import type { IMetaballFrontier } from "./IMetaballFrontier";
import type { IMetaballSupport } from "./IMetaballSupport";
import { evaluateMetaball } from "./evaluateMetaball";
import { extractMetaball } from "./extractMetaball";
import { sampleMetaball } from "./sampleMetaball";

/** Build the shared median hierarchy once, with an ID tie-break for equal centres. */
export function prepareMetaball(
  model: IAutoMovieMetaball,
  previous?: AutoMovieGeometryMetaball.IPrepared,
): AutoMovieGeometryMetaball.IPrepared {
  const balls = model.balls
    .map((ball) => ({ id: ball.id, ball }))
    .sort((a, b): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let peak: number = 0;
  let slope: number = 0;
  const supports: IMetaballSupport[] = balls.map(
    ({ id, ball }, index): IMetaballSupport => {
      if (id.trim().length === 0 || balls[index - 1]?.id === id)
        throw new RangeError("Metaball IDs must be nonblank and unique.");
      const { center, radius, strength } = ball;
      if (
        radius <= 0 ||
        strength <= 0
      )
        throw new RangeError("Metaball radius and strength must be positive.");
      // The largest possible derivative component is bounded by 6w/R.
      const centre: AutoMovieVector3Tuple = [center[0], center[1], center[2]];
      peak = upperSum(peak, strength);
      const ratio: number = strength / radius;
      // A subnormal quotient can vanish before the factor of six restores it.
      const derivative: number = ratio < MINIMUM_NORMAL_BINARY64
        ? (-6 * strength) / radius
        : -6 * ratio;
      slope = upperSum(slope, -derivative);
      // Round the support outwards. Exact endpoints stay fixed at lattice boundaries.
      const low: number[] = centre.map((x: number): number => -upperSum(-x, radius));
      const high: number[] = centre.map((x: number): number => upperSum(x, radius));
      // Accumulated peak, slope or an outward support endpoint can exceed binary64.
      if (
        Math.abs(peak) === Infinity ||
        Math.abs(slope) === Infinity ||
        low.includes(-Infinity) ||
        high.includes(Infinity)
      )
        throw new RangeError("Metaball support or density is outside the field domain.");
      return {
        id,
        centre,
        low,
        high,
        radius,
        strength,
        derivative,
      };
    },
  );
  const root: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
    buildMeshQueryHierarchy(supports);
  const inheritedFrontier: IMetaballFrontier | undefined = previous?.frontier;
  let latestFrontier: IMetaballFrontier | undefined;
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
      extractMetaball(root, supports, options, {
        previous: latestFrontier ?? inheritedFrontier,
        onStore: (next: IMetaballFrontier): void => {
          latestFrontier = next;
        },
      }),
    get frontier(): IMetaballFrontier | undefined {
      return latestFrontier ?? inheritedFrontier;
    },
  };
}
