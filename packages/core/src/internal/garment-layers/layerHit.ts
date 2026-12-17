import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { AutoMovieCoreVector3 as v } from "../../math/algebra/AutoMovieCoreVector3";
import { readIndexedClothPoint } from "../soft-body-contact/readIndexedClothPoint";
import type { ILayerContact } from "./ILayerContact";
import type { ILayerHit } from "./ILayerHit";

/** Orthogonal barycentrics as in Ericson, Real-Time Collision Detection, 3.4. */
export function layerHit(
  contact: ILayerContact,
  surface: Float64Array,
): (
  point: Vector,
) => ILayerHit | null | undefined {
  const faces: ((point: Vector) => ILayerHit | null | undefined)[] = [];
  for (let i: number = 0; i < contact.triangles.length; i += 3) {
    const ids: readonly number[] = contact.triangles.slice(i, i + 3);
    const a: Vector = readIndexedClothPoint(surface, ids[0]!);
    const ab: Vector = v.subtract(readIndexedClothPoint(surface, ids[1]!), a);
    const ac: Vector = v.subtract(readIndexedClothPoint(surface, ids[2]!), a);
    const cross: Vector = v.cross(ab, ac);
    const norm: number = v.dot(cross, cross);
    if (!(norm > 0 && Number.isFinite(norm))) return (): null => null;
    const normal: Vector = v.scale(cross, contact.sign / Math.sqrt(norm));
    // The reciprocal basis is fixed for every probe against this face.
    const u: Vector = v.scale(v.cross(ac, cross), 1 / norm);
    const w: Vector = v.scale(v.cross(cross, ab), 1 / norm);
    faces.push((point: Vector): ILayerHit | null | undefined => {
      const ap: Vector = v.subtract(point, a);
      const s: number = v.dot(ap, u);
      const t: number = v.dot(ap, w);
      if (!Number.isFinite(s + t)) return null;
      if (s < 0 || t < 0 || s + t > 1) return undefined;
      const distance: number = v.dot(ap, normal);
      if (!Number.isFinite(distance)) return null;
      return {
        normal,
        gap: distance - contact.distance,
        ids,
        weights: [1 - s - t, s, t],
      };
    });
  }
  return (point: Vector): ILayerHit | null | undefined => {
    let nearest: ILayerHit | undefined;
    let best: number = Infinity;
    for (const face of faces) {
      const hit: ILayerHit | null | undefined = face(point);
      if (hit === null) return null;
      if (!hit) continue;
      const distance: number = Math.abs(hit.gap + contact.distance);
      if (distance < best) {
        best = distance;
        nearest = hit;
      }
    }
    return nearest;
  };
}
