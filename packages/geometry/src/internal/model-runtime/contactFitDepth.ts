import type {
  IAutoMovieModelFit,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalShapeSpan } from "../physical-shape-reads/preparePhysicalShapeSpan";
import { rotateVector } from "../rotation/quaternion";
import { sumRemainder } from "../scalar-arithmetic/sumRemainder";
import { dot, normalize, subtract } from "../vectors/vector3";
import type { IModelPiece } from "./IModelPiece";

/** Project the placed solids once at rest, using the first element's origin and axes. */
export function contactFitDepth(
  fit: IAutoMovieModelFit.IDeclared,
  direction: IAutoMovieVector3,
  first: IAutoMovieTransform | undefined,
  named: (name: string) => readonly IModelPiece[],
  solids: ReadonlyMap<string, readonly IAutoMoviePhysicalShape[]>,
): number {
  if (fit.depth !== undefined || fit.parts.length !== 2 || fit.parts[0] === fit.parts[1])
    throw new RangeError("A contact fit needs two different parts and no fixed depth");
  if (!first) throw new RangeError("A contact fit needs a placed first part");
  const origin = first.translation;
  const size = Math.max(Math.abs(direction.x), Math.abs(direction.y), Math.abs(direction.z));
  if (!Number.isFinite(size) || size === 0)
    throw new RangeError("A contact fit needs a finite nonzero direction");
  const axis = normalize(rotateVector(first.rotation, normalize(direction)));
  const pose = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  function limit(name: string, high: boolean): [number, number] {
    let result = high ? -Infinity : Infinity;
    let tail = 0;
    for (const { part, element, form, frame } of named(name)) {
      const placed = solids.get(part.id);
      if (placed) {
        for (const solid of placed) project(solid);
      } else if (!element.drawn && form.solid) {
        // Assembly without body properties still has the local construction solids.
        project({ ...form.solid, transform: { position: frame.translation, rotation: frame.rotation } });
      }
    }
    if (!Number.isFinite(result))
      throw new RangeError("A contact fit needs a finite solid on each side");
    return [result, tail];

    function project(solid: IAutoMoviePhysicalShape): void {
      const { position, rotation } = solid.transform;
      const span = preparePhysicalShapeSpan({
        ...solid, transform: { position: pose.position, rotation },
      })(pose, axis);
      const centre = dot(subtract(position, origin), axis);
      const reach = high ? span[1] : span[0];
      const value = centre + reach;
      const error = sumRemainder(centre, reach, value);
      const order = value === result ? error - tail : value - result;
      if (high ? order > 0 : order < 0) {
        result = value;
        tail = error;
      }
    }
  }
  const [end, beyond] = limit(fit.parts[0]!, true);
  const [start, before] = limit(fit.parts[1]!, false);
  const depth = Math.max(0, (end - start) + (beyond - before));
  if (!Number.isFinite(depth)) throw new RangeError("The contact depth exceeds the finite range");
  return depth;
}
