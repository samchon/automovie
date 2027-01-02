import type {
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IModelForm } from "../model-form/IModelForm";
import { solidInterval } from "../model-runtime/solidInterval";
import type { IPhysicalShapeFrame } from "../physical-shape/frame/IPhysicalShapeFrame";
import { preparePhysicalShapeFrame } from "../physical-shape/frame/preparePhysicalShapeFrame";
import { preparePhysicalShapeSupport } from "../physical-shape-reads/preparePhysicalShapeSupport";
import { inverse, rotateVector } from "../rotation/quaternion";
import { add, addScaled, distance, dot, length, normalize, subtract } from "../vectors/vector3";
import { projectRevolvedRay } from "./projectRevolvedRay";

/**
 * Project a leaf port or site origin onto the leaf's physical solid in leaf coordinates.
 *
 * `"farthest"` adds `origin` as an offset to the support point along `toward`.
 * `"enter"` and `"exit"` cast a ray from `origin` along `toward` to the first entry or
 * last exit of the leaf's physical forms. For smooth revolved shapes without explicit
 * facet counts, the ray is intersected against the analytic surface of revolution so hit
 * points and outward normals do not carry polygon-chord bias. Shift the selected hit along
 * its outward normal and then in leaf axes. Return the normal only for frame alignment.
 */
export function projectPartLeafOrigin(
  projection: IAutoMoviePartLeaf.IFarthest | IAutoMoviePartLeaf.IRay,
  origin: IAutoMovieVector3,
  forms: readonly Pick<IModelForm, "frame" | "solid">[],
  shape?: IAutoMoviePartLeaf.Shape,
): {
  readonly origin: IAutoMovieVector3;
  /** The physical cell carrying this point, before any appearance splits. */
  readonly cell: number;
  readonly normal?: IAutoMovieVector3;
} {
  const raw: IAutoMovieVector3 = {
    x: projection.toward[0],
    y: projection.toward[1],
    z: projection.toward[2],
  };
  const direction: IAutoMovieVector3 = normalize(raw);
  if (dot(direction, direction) === 0)
    throw new RangeError("A leaf projection requires a nonzero direction.");

  let cell = -1;
  if (projection.type === "farthest") {
    let best: number = -Infinity;
    let bestPoint: IAutoMovieVector3 | undefined;
    for (const [index, form] of forms.entries()) {
      if (!form.solid) continue;
      const point: IAutoMovieVector3 = preparePhysicalShapeSupport(form.solid)(
        {
          position: form.frame.translation,
          rotation: form.frame.rotation,
        },
        direction,
      );
      const distance: number = dot(point, direction);
      if (distance > best) {
        cell = index;
        best = distance;
        bestPoint = point;
      }
    }
    if (!bestPoint)
      throw new RangeError("A farthest projection requires a physical solid on the leaf.");
    const shifted: IAutoMovieVector3 = add(bestPoint, origin);
    if (
      overflowsBinary64(shifted.x) ||
      overflowsBinary64(shifted.y) ||
      overflowsBinary64(shifted.z)
    )
      throw new RangeError("Projected farthest origin overflowed binary64.");
    return { origin: shifted, cell };
  }

  const exit: boolean = projection.type === "exit";
  let firstSolidCell: number = -1;
  for (const [index, form] of forms.entries()) {
    if (form.solid) {
      firstSolidCell = index;
      break;
    }
  }
  if (firstSolidCell < 0)
    throw new RangeError("A ray projection requires a physical solid on the leaf.");

  const analytic = shape !== undefined
    ? projectRevolvedRay(shape, origin, direction, exit)
    : undefined;
  let point: IAutoMovieVector3;
  let outwardNormal: IAutoMovieVector3 | undefined;

  if (analytic !== undefined) {
    if (analytic === null)
      throw new RangeError("No forward surface intersection on the leaf solid.");
    point = checkedPoint(analytic.point);
    outwardNormal = analytic.normal;
    // Pick the carrying physical cell along the ray, or the closest cell on grazing rim hits.
    let bestCellT: number = exit ? -Infinity : Infinity;
    let bestCellTail: number = 0;
    for (const [index, form] of forms.entries()) {
      if (!form.solid) continue;
      const placed = preparePhysicalShapeFrame(form.solid)({
        position: form.frame.translation,
        rotation: form.frame.rotation,
      });
      const local = inverse(placed.rotation);
      const hit = solidInterval(
        form.solid,
        rotateVector(local, subtract(origin, placed.centre)),
        rotateVector(local, direction),
      );
      if (!hit) continue;
      const t: number = exit ? hit.exit : hit.enter;
      if (t < 0 || overflowsBinary64(t)) continue;
      const low: number = exit ? hit.exitTail : hit.enterTail;
      const order: number = t === bestCellT ? low - bestCellTail : t - bestCellT;
      if (exit ? order > 0 : order < 0) {
        cell = index;
        bestCellT = t;
        bestCellTail = low;
      }
    }
    if (cell < 0) {
      let nearestDist: number = Infinity;
      for (const [index, form] of forms.entries()) {
        if (!form.solid) continue;
        const placed = preparePhysicalShapeFrame(form.solid)({
          position: form.frame.translation,
          rotation: form.frame.rotation,
        });
        const gap: number = distance(point, placed.centre);
        if (gap < nearestDist) {
          nearestDist = gap;
          cell = index;
        }
      }
      if (cell < 0) cell = firstSolidCell;
    }
  } else {
    let best: number = exit ? -Infinity : Infinity;
    let tail = 0;
    let bestFrame: IPhysicalShapeFrame | undefined;
    let bestHit: ReturnType<typeof solidInterval> = null;
    for (const [index, form] of forms.entries()) {
      if (!form.solid) continue;
      const placed = preparePhysicalShapeFrame(form.solid)({
        position: form.frame.translation,
        rotation: form.frame.rotation,
      });
      const local = inverse(placed.rotation);
      const hit = solidInterval(
        form.solid,
        rotateVector(local, subtract(origin, placed.centre)),
        rotateVector(local, direction),
      );
      if (!hit) continue;
      if (!exit && hit.enter < 0 && hit.exit > 0)
        throw new RangeError("An enter projection cannot start inside the leaf solid.");
      const t: number = exit ? hit.exit : hit.enter;
      if (t < 0 || overflowsBinary64(t)) continue;
      const low = exit ? hit.exitTail : hit.enterTail;
      const order = t === best ? low - tail : t - best;
      if (exit ? order > 0 : order < 0) {
        cell = index;
        best = t;
        tail = low;
        bestFrame = placed;
        bestHit = hit;
      }
    }
    if (!bestFrame || !bestHit || overflowsBinary64(best))
      throw new RangeError("No forward surface intersection on the leaf solid.");
    point = checkedPoint(add(
      bestFrame.centre,
      rotateVector(bestFrame.rotation, exit ? bestHit.exitPoint : bestHit.entryPoint),
    ));
    if (projection.normal === true || (projection.normalOffset ?? 0) !== 0) {
      outwardNormal = normalize(
        rotateVector(bestFrame.rotation, exit ? bestHit.exitNormal : bestHit.entryNormal),
      );
    }
  }

  const normalOffset: number = projection.normalOffset ?? 0;
  let normal: IAutoMovieVector3 | undefined;
  if (projection.normal === true || normalOffset !== 0) {
    normal = outwardNormal;
    if (normal !== undefined && length(normal) > 0) {
      if (normalOffset !== 0) point = checkedPoint(addScaled(point, normal, normalOffset));
    } else {
      throw new RangeError("Projected ray hit has no defined outward surface normal.");
    }
  }
  if (projection.offset !== undefined) {
    const [x, y, z]: readonly [number, number, number] = projection.offset;
    point = checkedPoint(add(point, { x, y, z }));
  }
  return projection.normal === true && normal
    ? { origin: point, cell, normal }
    : { origin: point, cell };

  function checkedPoint(value: IAutoMovieVector3): IAutoMovieVector3 {
    // Each translation can overflow before the next adds an opposing displacement.
    if (overflowsBinary64(value.x) || overflowsBinary64(value.y) || overflowsBinary64(value.z))
      throw new RangeError("Projected ray origin overflowed binary64.");
    return value;
  }
}
