import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import type { IRollingTread } from "./IRollingTread";
import { solidsSpanAlongAxis } from "./solidsSpanAlongAxis";

/**
 * Synthesize a cylindrical rolling tread about `axis` with radius `radius` and axial width
 * matching the extent of `solids` along `axis`, together with the site rotation aligning
 * local `+X` with `axis`.
 *
 * @returns `null` for a nonpositive radius or when no convex solid defines an axial span.
 */
export function synthesizeRollingTread(params: {
  readonly id: string;
  readonly material: string;
  readonly solids: readonly IAutoMovieRigSolid[];
  readonly axis: IAutoMovieVector3;
  readonly radius: number;
}): IRollingTread | null {
  if (params.radius <= 0) return null;
  const { id, material, solids, axis, radius }: typeof params = params;
  const span: readonly [number, number] | null = solidsSpanAlongAxis(
    solids,
    axis,
  );
  if (span === null) return null;
  const [low, high] = span;
  const siteRotation: IAutoMovieQuaternion = shortestArcBetween(
    { x: 1, y: 0, z: 0 },
    axis,
  );
  return {
    solid: {
      kind: "cylinder",
      id,
      material,
      transform: {
        position: AutoMovieGeometryVector3.scale(axis, (low + high) / 2),
        rotation: shortestArcBetween({ x: 0, y: 1, z: 0 }, axis),
      },
      radius,
      halfLength: (high - low) / 2,
    },
    siteRotation,
  };
}
