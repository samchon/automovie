import type { IAutoMovieLight, IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { dot } from "../vectors/vector3/dot";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import { FORWARD } from "./FORWARD";
import { NEAREST_SQUARED } from "./NEAREST_SQUARED";
import { projectedSolidAngle } from "./projectedSolidAngle";

/*
 * The geometric factor that turns a light's photometric intensity into
 * illuminance at the point: the cosine for a directional light, the windowed
 * inverse square law for point and spot lights, and the projected solid angle
 * for an area panel.
 */
export function incidence(
  light: IAutoMovieLight,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): number {
  const forward: IAutoMovieVector3 = rotateVector(
    light.transform.rotation,
    FORWARD,
  );
  if (light.type === "directional")
    return Math.max(
      0,
      -dot(
        normal,
        normalize(forward),
      ),
    );
  if (light.type === "area") return projectedSolidAngle(light, point, normal);

  const offset: IAutoMovieVector3 = subtract(
    light.transform.translation,
    point,
  );
  const squared: number = dot(offset, offset);
  if (squared === 0) return 0;
  const distance: number = Math.sqrt(squared);
  const toward: IAutoMovieVector3 = scale(offset, 1 / distance);
  if (light.type === "spot") {
    const axis: number = -dot(toward, normalize(forward));
    if (axis <= Math.cos((light.coneAngle * Math.PI) / 180)) return 0;
  }
  const window: number =
    light.range > 0
      ? Math.min(1, Math.max(0, 1 - powBinary64(distance / light.range, 4))) ** 2
      : 1;
  return (
    (Math.max(0, dot(normal, toward)) * window) /
    Math.max(squared, NEAREST_SQUARED)
  );
}
