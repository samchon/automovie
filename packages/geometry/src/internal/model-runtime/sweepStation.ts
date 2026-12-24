import type {
  IAutoMovieModelAnchor,
  IAutoMovieSweepSurface,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compileSweepResult } from "../mesh-sweep/compileSweepResult";
import { compose, facing } from "../rigid-transforms/transform";
import type { IModelPlacement } from "./IModelPlacement";

/** Prepare analytic reads only for sweeps actually used as anchors. */
export function sweepStation(
  placement: IModelPlacement, { at, angle }: IAutoMovieModelAnchor.IShare,
): IAutoMovieTransform {
  const shape = placement.element.shape;
  if (shape.type !== "sweep" || at < 0 || at > 1)
    throw new RangeError("Invalid sweep station");
  if (!placement.surface) {
    const result = compileSweepResult(shape.sweep);
    if (!result.success)
      throw new RangeError(result.errors.map((e) => e.reason).join(" / "));
    placement.surface = result.value;
  }
  const surface: IAutoMovieSweepSurface = placement.surface;
  const frame = surface.frame(at);
  if (angle === undefined)
    return compose(placement.frame, facing(frame.origin, frame.x, frame.normal));
  let v = (angle % 360) / 360;
  if (shape.sweep.correspondence === "parameter") {
    // A polygon parameter tracks corners rather than polar angle. Intersect each edge once.
    const section = shape.sweep.stations[0]!.section;
    if (section.type !== "polygon" || surface.loops !== 1 ||
      !shape.sweep.stations.every(({ section: s }) => s.type === "polygon" && s.points.length === section.points.length))
      throw new RangeError("A polar station needs direction correspondence or a single polygon loop");
    const count = section.points.length;
    const x = Math.abs(angle % 180) === 90 ? 0 : Math.cos(2 * Math.PI * v);
    const y = angle % 180 === 0 ? 0 : Math.sin(2 * Math.PI * v);
    let hit: number | undefined;
    let a = surface.section(at, 0);
    for (let k = 0; k < count; ++k) {
      const b = surface.section(at, (k + 1) / count);
      const left = x * a.y - y * a.x;
      const right = x * b.y - y * b.x;
      if (
        !left &&
        !right &&
        Math.max(x * a.x + y * a.y, x * b.x + y * b.y) >= 0
      )
        throw new RangeError("A station ray coincides with a sweep edge");
      if (left !== right) {
        const t = left / (left - right);
        if (
          t >= 0 &&
          t < 1 &&
          x * (a.x +
          (b.x -
          a.x) * t) + y * (a.y +
          (b.y -
          a.y) * t) > 0
        ) {
          if (hit !== undefined)
            throw new RangeError("Ambiguous sweep section crossing");
          hit = (k + t) / count;
        }
      }
      a = b;
    }
    if (hit === undefined)
      throw new RangeError("No forward sweep section crossing");
    v = hit;
  }
  return compose(
    placement.frame,
    facing(surface.point(at, v), surface.normal(at, v), surface.along(at, v)),
  );
}
