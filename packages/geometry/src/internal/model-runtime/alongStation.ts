import type {
  IAutoMovieModelShape,
  IAutoMoviePartLeaf,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { pathPoints } from "../model-form/pathPoints";
import { resolvedEnd } from "../model-form/resolvedEnd";
import { strutEnds } from "../model-form/strutEnds";
import { facing } from "../rigid-transforms/transform/facing";
import { cross, distance, length, normalize, subtract } from "../vectors/vector3";

interface IPath {
  readonly points: readonly IAutoMovieVector3[];
  readonly lengths: Float64Array;
}

/**
 * Read a frame on the physical centreline, before applying the port's
 * offset and rotation. The optional scope belongs to one bound leaf.
 */
export function alongStation(
  shape: IAutoMovieModelShape,
  { fraction, axis }: IAutoMoviePartLeaf.IAlong,
  scope?: { path?: IPath; readonly forms?: readonly IModelForm[] },
): IAutoMovieTransform {
  let share: number;
  if (fraction >= 0 && fraction <= 1) share = fraction;
  else throw new RangeError("A station fraction must lie between zero and one.");
  let a: IAutoMovieVector3;
  let b: IAutoMovieVector3;
  let across: IAutoMovieVector3 | undefined;
  switch (shape.type) {
    case "tube": {
      if (shape.stations.length < 2)
        throw new RangeError("A tube needs at least two stations.");
      a = { x: 0, y: shape.stations[0]!.y, z: 0 };
      b = { x: 0, y: shape.stations.at(-1)!.y, z: 0 };
      if (a.y >= b.y) throw new RangeError("A tube must rise along Y.");
      break;
    }
    case "strut":
      if (scope?.forms && (shape.length || shape.rim || shape.wall?.overlap)) {
        const form = scope.forms[0];
        if (!form) throw new RangeError("A strut station requires a resolved height.");
        [a, b] = strutEnds(form, form.frame);
      } else {
        a = resolvedEnd(shape.from);
        b = resolvedEnd(shape.to);
      }
      across = shape.section?.across;
      break;
    case "path": {
      const { points, lengths } = scope ? (scope.path ??= prepare()) : prepare();
      const at: number = fraction * lengths[lengths.length - 1]!;
      let low: number = 0;
      let high: number = lengths.length - 1;
      while (low + 1 < high) {
        const middle: number = Math.floor((low + high) / 2);
        if (lengths[middle]! <= at) low = middle;
        else high = middle;
      }
      a = points[low]!;
      b = points[high]!;
      share = (at - lengths[low]!) / (lengths[high]! - lengths[low]!);
      across = shape.section?.across;
      break;
    }
    case "assembly":
    case "bar":
    case "blade":
    case "box":
    case "capsule":
    case "cone":
    case "convex":
    case "cylinder":
    case "dome":
    case "drape":
    case "ellipsoid":
    case "extrusion":
    case "loft":
    case "mesh":
    case "oval":
    case "pattern":
    case "plate":
    case "revolution":
    case "ring":
    case "sheet":
    case "skin":
    case "sphere":
    case "stone":
    case "strap":
    case "torus":
      throw new RangeError("An along projection needs a strut, path or tube.");
  }
  const delta = subtract(b, a);
  // Opposite extremes may overflow when forming a direction.
  if (length(delta) === Infinity || (delta.x === 0 && delta.y === 0 && delta.z === 0))
    throw new RangeError("A station needs a representable nonzero span.");
  const tangent = normalize(delta);
  const guide = across ?? (delta.y === 0 && delta.z === 0
    ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 });
  const binormal = normalize(cross(tangent, normalize(guide)));
  if (length(binormal) === 0)
    throw new RangeError("The section direction must be independent of the tangent.");
  const normal = cross(binormal, tangent);
  const origin = share === 0 ? a : share === 1 ? b : {
    x: a.x + delta.x * share,
    y: a.y + delta.y * share,
    z: a.z + delta.z * share,
  };
  if (axis === "normal") return facing(origin, normal, binormal);
  if (axis === "binormal") return facing(origin, binormal, tangent);
  return facing(origin, tangent, normal);

  function prepare(): IPath {
    if (shape.type !== "path") throw new RangeError("Expected a path.");
    const points = pathPoints(shape);
    if (points.length < (shape.closed ? 3 : 2))
      throw new RangeError("Insufficient path endpoints.");
    if (shape.closed) points.push(points[0]!);
    const lengths = new Float64Array(points.length);
    for (let i: number = 1; i < points.length; ++i) {
      const next: number = lengths[i - 1]! + distance(points[i - 1]!, points[i]!);
      // A chord can overflow the sum or be too small to advance it.
      if (next === Infinity || next <= lengths[i - 1]!)
        throw new RangeError("Each path segment must advance its centreline length.");
      lengths[i] = next;
    }
    return { points, lengths };
  }
}
