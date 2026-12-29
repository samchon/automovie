import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieMetaball,
} from "@automovie/interface";

import type { AutoMovieGeometryMetaball } from "../../geometry/surface/AutoMovieGeometryMetaball";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMetaballFrontier } from "./IMetaballFrontier";
import type { IMetaballSupport } from "./IMetaballSupport";
import { evaluateMetaball } from "./evaluateMetaball";
import { extractMetaball } from "./extractMetaball";
import { sampleMetaball } from "./sampleMetaball";

/** Instance-local non-enumerable slot carrying the latest immutable extraction frontier. */
const METABALL_FRONTIER: unique symbol = Symbol("metaball.frontier");

interface IPreparedWithFrontier extends AutoMovieGeometryMetaball.IPrepared {
  readonly [METABALL_FRONTIER]?: () => IMetaballFrontier | undefined;
}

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
      peak += strength;
      const derivative: number = -6 * (strength / radius);
      slope -= derivative;
      // Accumulated peak density, slope bound, or padded support center can overflow binary64.
      if (
        Math.abs(peak) === Infinity ||
        Math.abs(slope) === Infinity ||
        centre.some(
          (x: number): boolean => Math.abs(x) + radius === Infinity,
        )
      )
        throw new RangeError("Metaball support or density is outside the field domain.");
      return {
        id,
        centre,
        low: centre.map((x: number): number => x - radius),
        high: centre.map((x: number): number => x + radius),
        radius,
        strength,
        derivative,
      };
    },
  );
  const root: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
    buildMeshQueryHierarchy(supports);
  const inheritedFrontier: IMetaballFrontier | undefined = (
    previous as IPreparedWithFrontier | undefined
  )?.[METABALL_FRONTIER]?.();
  let latestFrontier: IMetaballFrontier | undefined;
  const prepared: AutoMovieGeometryMetaball.IPrepared = {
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
  };
  Object.defineProperty(prepared, METABALL_FRONTIER, {
    enumerable: false,
    configurable: false,
    writable: false,
    value: (): IMetaballFrontier | undefined =>
      latestFrontier ?? inheritedFrontier,
  });
  return prepared;
}
