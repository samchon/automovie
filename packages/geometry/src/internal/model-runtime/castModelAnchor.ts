import type { IAutoMovieModelAnchor, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import { add, dot, length, scale, subtract } from "../vectors/vector3";

/** Intersect the ray with each authored limiting plane or sphere in model coordinates. */
export function castModelAnchor(
  { from, toward, stop }: IAutoMovieModelAnchor.ICast, frame: IAutoMovieTransform,
  resolve: (a: IAutoMovieModelAnchor) => IAutoMovieTransform,
): IAutoMovieTransform {
  const start = resolve(from);
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const ray = !toward ? rotateVector(start.rotation, up)
    : "to" in toward ? subtract(resolve(toward.to).translation, start.translation) : toward;
  const norm: number = length(ray);
  if (!(norm > 0 && Number.isFinite(norm))) throw new RangeError("Cast requires a nonzero finite direction");
  if (!stop || typeof stop === "string") throw new RangeError("Surface cast requires a resolved solid");
  const direction: IAutoMovieVector3 = scale(ray, 1 / norm);
  let best: number = Infinity;
  let rotation = frame.rotation;
  for (const bound of Array.isArray(stop) ? stop : [stop]) {
    let distance: number;
    let axes = frame.rotation;
    if ("plane" in bound) {
      if (bound.behind && Array.isArray(stop)) throw new RangeError("A list of stops must be forward");
      const plane = resolve(bound.plane);
      const normal = rotateVector(plane.rotation, up);
      const denominator = dot(direction, normal);
      if (!denominator) continue;
      distance = dot(subtract(plane.translation, start.translation), normal) / denominator;
      if (!bound.behind && distance < 0) continue;
      axes = plane.rotation;
    } else {
      if (!(bound.distance > 0)) throw new RangeError("A cast radius must be positive");
      const offset = subtract(start.translation, resolve(bound.from).translation);
      const b = dot(offset, direction);
      const c = dot(offset, offset) - bound.distance * bound.distance;
      const discriminant = b * b - c;
      if (discriminant < 0) continue;
      const root = Math.sqrt(discriminant);
      const q = -b - (b < 0 ? -root : root);
      const other = q ? c / q : 0;
      distance = Math.min(q < 0 ? Infinity : q, other < 0 ? Infinity : other);
    }
    if (distance < best) {
      best = distance;
      rotation = axes;
    }
  }
  if (!Number.isFinite(best)) throw new RangeError("No finite intersection with a cast stop");
  return of(add(start.translation, scale(direction, best)), rotation);
}
