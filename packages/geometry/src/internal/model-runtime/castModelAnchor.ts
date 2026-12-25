import type {
  IAutoMovieModelAnchor,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { quadraticRoots } from "../polynomial-roots/quadraticRoots";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import { add, dot, length, scale, subtract } from "../vectors/vector3";
import { modelSurfaceFrame } from "./modelSurfaceFrame";

/** Intersect the ray with each authored limiting plane or sphere in model coordinates. */
export function castModelAnchor(
  { from, toward, stop }: IAutoMovieModelAnchor.ICast, frame: IAutoMovieTransform,
  resolve: (a: IAutoMovieModelAnchor) => IAutoMovieTransform,
  forms: readonly IModelForm[] = [],
): IAutoMovieTransform {
  const start = resolve(from);
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const ray = !toward
    ? rotateVector(start.rotation, up)
    : "to" in toward
      ? subtract(resolve(toward.to).translation, start.translation)
      : toward;
  const norm: number = length(ray);
  // Own ray norm can overflow binary64 on wide spans.
  if (norm <= 0 || norm === Infinity)
    throw new RangeError("Cast requires a nonzero representable direction");
  const direction: IAutoMovieVector3 = scale(ray, 1 / norm);
  if (!stop || typeof stop === "string")
    return modelSurfaceFrame(forms, frame, start.translation, direction, stop === "exit");
  let best: number = Infinity;
  let rotation = frame.rotation;
  for (const bound of Array.isArray(stop) ? stop : [stop]) {
    let distance: number;
    let axes = frame.rotation;
    if ("plane" in bound) {
      if (bound.behind && Array.isArray(stop))
        throw new RangeError("A list of stops must be forward");
      const plane = resolve(bound.plane);
      const normal = rotateVector(plane.rotation, up);
      const denominator = dot(direction, normal);
      if (!denominator) continue;
      distance =
        dot(subtract(plane.translation, start.translation), normal) / denominator;
      if (!bound.behind && distance < 0) continue;
      axes = plane.rotation;
    } else {
      if (bound.distance <= 0)
        throw new RangeError("A cast radius must be positive");
      const offset = subtract(
        start.translation,
        resolve(bound.from).translation,
      );
      const b = dot(offset, direction);
      const c = dot(offset, offset) - bound.distance * bound.distance;
      distance =
        Math.min(...quadraticRoots(dot(direction, direction), 2 * b, c).filter((
        t,
      ) => t >= 0));
    }
    if (distance < best) {
      best = distance;
      rotation = axes;
    }
  }
  // Missing cast intersections leave the initial Infinity sentinel unchanged.
  if (best === Infinity)
    throw new RangeError("No finite intersection with a cast stop");
  return of(add(start.translation, scale(direction, best)), rotation);
}
