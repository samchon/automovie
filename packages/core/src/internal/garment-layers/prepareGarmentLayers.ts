import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentLayers as Layers } from "../../garment/AutoMovieCoreGarmentLayers";
import type { ILayerContact } from "./ILayerContact";
import { layerError } from "./layerError";
import { projectGarmentLayers } from "./projectGarmentLayers";

export function prepareGarmentLayers(
  layers: readonly Layers.ILayer[],
  contacts: readonly Layers.IContact[],
): IAutoMovieResult<Layers.Project, IAutoMovieGeometryError, null> {
  const errors: IAutoMovieGeometryError[] = [];
  const byId: Map<string, Layers.ILayer> = new Map();
  const pending: ILayerContact[] = [];
  for (const layer of layers) {
    if (!layer.id || byId.has(layer.id) || !(Number.isSafeInteger(layer.count) &&
      layer.count > 0) ||
        ![layer.thickness, layer.friction].every((v: number): boolean => Number.isFinite(v) && v >= 0))
      errors.push(layerError("layers", layer, "Use unique layer IDs, a positive particle count and finite nonnegative material parameters."));
    else byId.set(layer.id, layer);
  }
  for (const [index, contact] of contacts.entries()) {
    const inner: Layers.ILayer | undefined = byId.get(contact.inner);
    const outer: Layers.ILayer | undefined = byId.get(contact.outer);
    const path: string = `contacts[${index}]`;
    if (!inner || !outer || inner === outer || (inner.rigid && outer.rigid)) {
      errors.push(
        layerError(
          path,
          contact,
          "Pair distinct layers with at least one deformable sheet.",
        ),
      );
      continue;
    }
    const driver: Layers.ILayer = outer.rigid ? outer : inner;
    const driven: Layers.ILayer = outer.rigid ? inner : outer;
    const { particles, triangles, attached } = contact;
    const distance: number = inner.thickness + outer.thickness;
    if (!Number.isFinite(distance) || !particles.length || new Set(particles).size !== particles.length ||
        !triangles.length || triangles.length % 3 !== 0 ||
        !particles.every((i: number): boolean => Number.isInteger(i) && i >= 0 && i < driven.count) ||
        !triangles.every((i: number): boolean => Number.isInteger(i) && i >= 0 && i < driver.count) ||
        attached?.some((i: number): boolean => !particles.includes(i))) {
      errors.push(
        layerError(
          path,
          contact,
          "Use valid overlap triangles, unique driven particles, their attachments and finite combined thickness.",
        ),
      );
      continue;
    }
    pending.push({
      ...contact,
      driver: driver.id,
      driven: driven.id,
      sign: outer.rigid ? -1 : 1,
      distance,
      friction: Math.min(inner.friction, outer.friction),
      held: new Set(attached),
    });
  }
  // Kahn (1962). Only a shared particle in overlapping patches creates
  // a dependency, so a shirt may be tucked in front and loose behind.
  // A rigid outer shell reverses the direction of projection. Check the
  // declared inside-to-outside order separately before scheduling drivers.
  function order(logical: boolean): ILayerContact[] {
    const remaining: ILayerContact[] = pending.slice();
    const ordered: ILayerContact[] = [];
    while (remaining.length) {
      const index: number = remaining.findIndex((
        candidate: ILayerContact,
      ): boolean =>
        !remaining.some((other: ILayerContact): boolean => {
          if (
            logical ? other.outer !== candidate.inner : other.driven !== candidate.driver
          )
            return false;
          const writes: readonly number[] = logical && other.sign < 0 ? other.triangles : other.particles;
          const reads: readonly number[] = logical && candidate.sign < 0 ? candidate.particles : candidate.triangles;
          return writes.some((id: number): boolean => reads.includes(id));
        }));
      if (index < 0) {
        errors.push(
          layerError(
            "contacts",
            remaining,
            "Layer order must be acyclic in each overlap.",
          ),
        );
        break;
      }
      ordered.push(remaining.splice(index, 1)[0]!);
    }
    return ordered;
  }
  const insideOut: ILayerContact[] = order(true);
  const ordered: ILayerContact[] = !errors.length && pending.some((
    p: ILayerContact,
  ): boolean => p.sign < 0)
    ? order(false)
    : insideOut;
  if (errors.length) return { success: false, value: null, errors };
  const project: Layers.Project = (predicted, previous) =>
    projectGarmentLayers(byId, ordered, predicted, previous);
  return { success: true, value: project };
}
