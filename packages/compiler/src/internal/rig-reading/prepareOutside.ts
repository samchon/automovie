import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare the distance of a point from a convex solid, 0 within it. A solid that is not
 * convex by its kind gives `null`.
 */
export function prepareOutside(
  solid: IAutoMovieRigSolid,
): ((
  point: IAutoMovieVector3,
) => number) | null {
  if (solid.kind === "mesh" || solid.kind === "terrain") return null;
  if (solid.kind === "cylinder") {
    const inward = AutoMovieGeometryRigidTransform.preparePoint(
      AutoMovieGeometryRigidTransform.inverse(solid.transform),
    );
    return (point) => {
      const { x, y, z } = inward(point);
      return AutoMovieGeometryMath.hypot(
        Math.max(0, AutoMovieGeometryMath.hypot(x, z) - solid.radius),
        Math.max(0, Math.abs(y) - solid.halfLength),
      );
    };
  }
  const core: Separation.ISeparationCore = Separation.prepareSeparationCore(
    solid,
  );
  const spot: Separation.ISeparationCore = Separation.assembleSeparationCore(
    { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    [{ x: 0, y: 0, z: 0 }],
    [],
    [],
    0,
  );
  const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const at: Float64Array = Float64Array.from(still);
  const work: Separation.ISeparationWorkspace = Separation.createSeparationWorkspace(
    [core, spot],
  );
  const found: Separation.ISeparation = Separation.createSeparation();
  return ({ x, y, z }) => {
    at[0] = x;
    at[1] = y;
    at[2] = z;
    Separation.separateCores(
      core,
      still,
      0,
      spot,
      at,
      0,
      Infinity,
      work,
      found,
    );
    return Math.max(0, found.distance);
  };
}
