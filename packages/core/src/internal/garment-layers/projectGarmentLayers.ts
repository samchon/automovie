import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentLayers as Layers } from "../../garment/AutoMovieCoreGarmentLayers";
import { AutoMovieCoreVector3 as v } from "../../math/algebra/AutoMovieCoreVector3";
import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";
import { readIndexedClothPoint as point } from "../soft-body-contact/readIndexedClothPoint";
import type { ILayerContact } from "./ILayerContact";
import type { ILayerHit } from "./ILayerHit";
import { layerError } from "./layerError";
import { layerHit } from "./layerHit";

/**
 * One-way contact with a prescribed driver. Use the same Coulomb displacement
 * bound as prepareIndexedClothSelfContact (Bridson et al., 2002, section 7).
 */
export function projectGarmentLayers(
  layers: ReadonlyMap<string, Layers.ILayer>,
  ordered: readonly ILayerContact[],
  predicted: Layers.Positions,
  previous?: Layers.Positions,
): IAutoMovieResult<Layers.IFrame, IAutoMovieGeometryError, null> {
  const errors: IAutoMovieGeometryError[] = [];
  function copy(input: Layers.Positions): Map<string, Float64Array> {
    const data: Map<string, Float64Array> = new Map();
    for (const [id, values] of input) {
      const layer: Layers.ILayer | undefined = layers.get(id);
      if (!layer || values.length !== layer.count * 3) {
        errors.push(
          layerError(
            id,
            values.length,
            "Supply one XYZ triple per known particle.",
          ),
        );
        continue;
      }
      const buffer: Float64Array = Float64Array.from(values);
      if (!buffer.every(Number.isFinite))
        errors.push(layerError(id, values, "Supply finite positions."));
      data.set(id, buffer);
    }
    return data;
  }
  const positions: Map<string, Float64Array> = copy(predicted);
  const before: Map<string, Float64Array> = copy(previous ?? new Map());
  if (errors.length) return { success: false, value: null, errors };
  const observations: Layers.IObservation[] = [];
  const probes: ReturnType<typeof layerHit>[] = [];
  for (const pair of ordered) {
    const surface: Float64Array | undefined = positions.get(pair.driver);
    const cloth: Float64Array | undefined = positions.get(pair.driven);
    if (!surface || !cloth) continue;
    const oldSurface: Float64Array | undefined = before.get(pair.driver);
    const oldCloth: Float64Array | undefined = before.get(pair.driven);
    const probe: ReturnType<typeof layerHit> = layerHit(pair, surface);
    // The order excludes subsequent edits to any of the driving vertices.
    probes.push(probe);
    const previousProbe: ReturnType<typeof layerHit> | undefined =
      oldSurface && oldCloth ? layerHit(pair, oldSurface) : undefined;
    let drag: number = 0;
    let slip: number = 0;
    let contacts: number = 0;
    for (const id of pair.particles) {
      const p: Vector = point(cloth, id);
      const held: boolean = pair.held.has(id);
      const prior: Vector | undefined = oldCloth && oldSurface
        ? point(oldCloth, id)
        : undefined;
      const hit: ILayerHit | undefined | null = probe(p);
      const old: ILayerHit | undefined | null = prior
        ? previousProbe!(prior)
        : undefined;
      if (hit === null || old === null || (held && !(prior ? old : hit))) {
        errors.push(
          layerError(
            pair.driven,
            id,
            "Use regular triangles and keep attachments on the supplied patch.",
          ),
        );
        continue;
      }
      const start: ILayerHit | undefined = prior ? old : hit;
      if (
        start &&
        !(start.gap >= -FILM_REFINEMENT &&
        start.gap + pair.distance >= 0)
      ) {
        errors.push(
          layerError(
            pair.driven,
            id,
            "A layer started trapped beneath its required offset.",
          ),
        );
        continue;
      }
      if (!prior || (!held && (!hit || hit.gap > 0))) continue;
      const basis: ILayerHit = held ? old! : hit!;
      let motion: Vector = { x: 0, y: 0, z: 0 };
      for (const [index, vertex] of basis.ids.entries())
        motion =
          v.addScaled(motion, v.subtract(point(surface, vertex), point(oldSurface!, vertex)), basis.weights[index]!);
      let normal: Vector = basis.normal;
      if (held) {
        const a: Vector = point(surface, basis.ids[0]!);
        normal = v.scale(v.normalize(v.cross(
          v.subtract(point(surface, basis.ids[1]!), a),
          v.subtract(point(surface, basis.ids[2]!), a),
        )), pair.sign);
        // Transport the normal offset as well as the barycentric foot.
        motion =
          v.addScaled(motion, v.subtract(normal, basis.normal), basis.gap + pair.distance);
      }
      const relative: Vector = v.subtract(v.subtract(p, prior), motion);
      const slide: Vector = v.addScaled(
        relative,
        normal,
        -v.dot(relative, normal),
      );
      const length: number = v.length(slide);
      const pull: number = held
        ? length
        : Math.min(length, pair.friction * -basis.gap);
      const result: Vector = held
        ? v.add(prior, motion)
        : v.addScaled(
            v.addScaled(p, normal, -basis.gap),
            slide,
            length > 0 ? -pull / length : 0,
          );
      cloth.set([result.x, result.y, result.z], 3 * id);
      drag = Math.max(drag, pull);
      slip = Math.max(slip, length - pull);
      ++contacts;
    }
    observations.push({
      inner: pair.inner,
      outer: pair.outer,
      gap: null,
      drag,
      slip,
      contacts,
    });
  }
  // Later patches can invalidate a contact. Measure only the final geometry.
  let index: number = 0;
  for (const pair of ordered) {
    const surface: Float64Array | undefined = positions.get(pair.driver);
    const cloth: Float64Array | undefined = positions.get(pair.driven);
    if (!surface || !cloth) continue;
    let gap: number | null = null;
    for (const id of pair.particles) {
      const hit: ILayerHit | null | undefined = probes[index]!(
        point(cloth, id),
      );
      if (
        hit === null ||
        (hit &&
        !(hit.gap >= -FILM_REFINEMENT &&
        hit.gap + pair.distance >= 0)) ||
        (!hit &&
        pair.held.has(id))
      )
        errors.push(layerError(pair.driven, id, "The resolved layer contact must retain its prescribed order."));
      if (hit) gap = Math.min(gap ?? Infinity, hit.gap);
    }
    observations[index] = { ...observations[index]!, gap };
    ++index;
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: { positions, observations } };
}
