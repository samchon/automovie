import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMedium,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Analytical Beer-Lambert transmittance through one or more participating
 * media along the ray `origin + s * unitDirection` for `s in [0, distanceMeters]`
 * (#8789 D3).
 *
 * - Uniform media: `exp(-(scattering + absorption) * distance)`.
 * - Exponential height layers (`layer`): exact closed-form integral of
 *   `exp(-(y(s) - baseHeight) / scaleHeight)` along the ray.
 * - Ellipsoids (`within`): exact parabolic chord integral matching Render's
 *   `writeMediumWay` GLSL evaluation (`1 - r^2`).
 * - Satisfies `T(a + b) = T(a) * T(b)` along any split of the same ray.
 */
export function mediumTransmittance(
  media: readonly IAutoMovieMedium[],
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  distanceMeters: number,
): number {
  if (media.length === 0 || distanceMeters <= 0) return 1;
  const dirLen: number = AutoMovieGeometryMath.hypot(
    direction.x,
    direction.y,
    direction.z,
  );
  if (dirLen <= 0 || dirLen === Infinity) return 1;
  const unitDir: IAutoMovieVector3 = {
    x: direction.x / dirLen,
    y: direction.y / dirLen,
    z: direction.z / dirLen,
  };

  let opticalDepth: number = 0;
  for (const medium of media) {
    const extinction: number = medium.scattering + medium.absorption;
    if (extinction <= 0) continue;

    if (medium.layer !== undefined) {
      const { baseHeight, scaleHeight } = medium.layer;
      if (scaleHeight <= 0) continue;
      const y0: number = origin.y - baseHeight;
      const dy: number = unitDir.y;
      const startDensity: number = AutoMovieGeometryMath.exp(-y0 / scaleHeight);
      if (Math.abs(dy) < 1e-9) {
        opticalDepth += extinction * startDensity * distanceMeters;
      } else {
        const endDensity: number = AutoMovieGeometryMath.exp(
          -(y0 + dy * distanceMeters) / scaleHeight,
        );
        opticalDepth +=
          extinction * (scaleHeight / dy) * (startDensity - endDensity);
      }
      continue;
    }

    if (medium.within !== undefined) {
      const { center, rotation, radii } = medium.within;
      if (radii.x <= 0 || radii.y <= 0 || radii.z <= 0) continue;
      const invRot = AutoMovieGeometryQuaternion.inverse(rotation);
      const relOrigin: IAutoMovieVector3 =
        AutoMovieGeometryQuaternion.rotateVector(
          invRot,
          AutoMovieGeometryVector3.subtract(origin, center),
        );
      const localDir: IAutoMovieVector3 =
        AutoMovieGeometryQuaternion.rotateVector(invRot, unitDir);
      const start: IAutoMovieVector3 = {
        x: relOrigin.x / radii.x,
        y: relOrigin.y / radii.y,
        z: relOrigin.z / radii.z,
      };
      const way: IAutoMovieVector3 = {
        x: localDir.x / radii.x,
        y: localDir.y / radii.y,
        z: localDir.z / radii.z,
      };
      const fall: number = Math.max(
        way.x * way.x + way.y * way.y + way.z * way.z,
        1e-24,
      );
      const foot: number =
        -(start.x * way.x + start.y * way.y + start.z * way.z) / fall;
      const cx: number = start.x + foot * way.x;
      const cy: number = start.y + foot * way.y;
      const cz: number = start.z + foot * way.z;
      const core: number = 1 - (cx * cx + cy * cy + cz * cz);
      if (core <= 0) continue;
      const halfSpan: number = Math.sqrt(core / fall);
      const from: number = Math.max(-halfSpan, Math.min(halfSpan, -foot));
      const to: number = Math.max(
        -halfSpan,
        Math.min(halfSpan, distanceMeters - foot),
      );
      if (to > from) {
        opticalDepth +=
          extinction *
          (core * (to - from) -
            (fall * (to * to * to - from * from * from)) / 3);
      }
      continue;
    }

    opticalDepth += extinction * distanceMeters;
  }

  return AutoMovieGeometryMath.exp(-opticalDepth);
}
