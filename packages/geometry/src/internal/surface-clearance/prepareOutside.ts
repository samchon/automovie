import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { inverse } from "../rigid-transforms/rigidTransform/inverse";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { assembleSeparationCore } from "../shape-separation/assembleSeparationCore";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { separateCores } from "../shape-separation/separateCores";
import { INDEPENDENT_OUTSIDE } from "./INDEPENDENT_OUTSIDE";
import { OUTSIDE_LIMIT } from "./OUTSIDE_LIMIT";

/**
 * Prepare an outside-distance query from a point to a convex rig solid, returning `0` inside
 * the solid and positive Euclidean distance outside it.
 *
 * Cylinders are evaluated analytically in the cylinder's local frame; spheres, capsules,
 * boxes, and convex hulls use GJK/EPA separation against a point core.
 *
 * @returns `null` for non-convex kinds (`mesh`, `terrain`).
 */
export function prepareOutside(
  solid: IAutoMovieRigSolid,
): ((point: IAutoMovieVector3) => number) | null {
  if (solid.kind === "mesh" || solid.kind === "terrain") return null;
  if (solid.kind === "cylinder") {
    const frame = inverse(solid.transform);
    const inward = preparePoint(frame);
    const { radius, halfLength } = solid;
    const distance = (point: IAutoMovieVector3): number => {
      const { x, y, z } = inward(point);
      return hypotBinary64(
        Math.max(0, hypotBinary64(x, z) - radius),
        Math.max(0, Math.abs(y) - halfLength),
      );
    };
    const { x, y, z, w } = frame.rotation;
    if (radius >= 0 && radius <= OUTSIDE_LIMIT &&
        halfLength >= 0 && halfLength <= OUTSIDE_LIMIT && bounded(frame.position) &&
        Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w)) <= 1)
      Object.defineProperty(distance, INDEPENDENT_OUTSIDE, { value: distance });
    return distance;
  }
  const core: ISeparationCore = prepareSeparationCore(solid);
  const spot: ISeparationCore = assembleSeparationCore(
    { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    [{ x: 0, y: 0, z: 0 }],
    [],
    [],
    0,
  );
  const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const at: Float64Array = Float64Array.from(still);
  const work: ISeparationWorkspace = createSeparationWorkspace([core, spot]);
  const found: ISeparation = createSeparation();
  const distance = ({ x, y, z }: IAutoMovieVector3): number => {
    at[0] = x;
    at[1] = y;
    at[2] = z;
    separateCores(core, still, 0, spot, at, 0, Infinity, work, found);
    return Math.max(0, found.distance);
  };
  // Two point cores always overwrite the sphere result before reading it.
  // General hull queries can raise a solver refusal, even on a covered face.
  if (solid.kind === "sphere" && solid.radius >= 0 &&
      solid.radius <= OUTSIDE_LIMIT && bounded(solid.transform.position)) {
    const { x, y, z, w } = solid.transform.rotation;
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w)) <= 1)
      Object.defineProperty(distance, INDEPENDENT_OUTSIDE, { value: distance });
  }
  return distance;
}

function bounded({ x, y, z }: IAutoMovieVector3): boolean {
  return Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= OUTSIDE_LIMIT;
}
