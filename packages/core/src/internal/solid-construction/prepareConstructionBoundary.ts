import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieSolidBody,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { solidSurfacePoint } from "../solid-trace/solidSurfacePoint";
import type { IConstructionBoundary } from "./IConstructionBoundary";
import type { IConstructionBoundaryFact } from "./IConstructionBoundaryFact";
import type { IConstructionBoundaryReader } from "./IConstructionBoundaryReader";
import { detachConstructionFinding } from "./detachConstructionFinding";
import { indexConstructionSurfaces } from "./indexConstructionSurfaces";

/**
 * Rebind each index to the current trim before looking up its evaluator and
 * exact chart coordinates. Renumbering or splitting seam rows can preserve
 * positions. Neither operation certifies incidence, orientation or winding.
 *
 * Retain at most the last accepted selection. Failed or superseded edits
 * cannot overwrite a successful one. Dropping this reader releases its facts.
 */
export function prepareConstructionBoundary(): IConstructionBoundaryReader {
  type Stations = Map<number, Map<number, IConstructionBoundaryFact>>;
  type Samples = Map<IAutoMovieSolidSurface, Stations>;
  function key(coordinate: number): number {
    // Map identifies both zeros. Infinity is excluded by chart admission.
    return Object.is(coordinate, -0) ? Infinity : coordinate;
  }
  function retain(samples: Samples, fact: IConstructionBoundaryFact): void {
    let stations: Stations | undefined = samples.get(fact.surface);
    if (stations === undefined) {
      stations = new Map();
      samples.set(fact.surface, stations);
    }
    const address: number = key(fact.u);
    let phases: Map<number, IConstructionBoundaryFact> | undefined = stations.get(
      address,
    );
    if (phases === undefined) {
      phases = new Map();
      stations.set(address, phases);
    }
    phases.set(key(fact.v), fact);
  }
  let accepted: number = 0;
  let revision: number = 0;
  let prior: IConstructionBoundaryFact[] = [];
  let roster: IConstructionBoundary["surfaces"] | undefined;
  let authorities: ReturnType<typeof indexConstructionSurfaces> | undefined;
  return (
    publication: IConstructionBoundary,
    indices: readonly number[],
    reusable?: ReadonlySet<IAutoMovieSolidSurface>,
  ): ReturnType<IConstructionBoundaryReader> => {
    if (indices.length === 0) return { success: true, value: [] };
    const ordinal: number = ++revision;
    const before: typeof prior = prior;
    const current: IConstructionBoundary["surfaces"] = publication.surfaces;
    const surfaces: ReturnType<typeof indexConstructionSurfaces> =
      current === roster && authorities !== undefined
        ? authorities
        : indexConstructionSurfaces(current);
    const points: IAutoMovieSolidBody.IPublishedPoint[] = publication.body.points;
    const positions: AutoMovieVector3Tuple[] = [];
    const errors: IAutoMovieGeometryError[] = [];
    let warnings: IAutoMovieGeometryError[] | undefined;
    const next: IConstructionBoundaryFact[] = [];
    let known: Samples | undefined;
    for (const index of indices) {
      const point: IAutoMovieSolidBody.IPublishedPoint | undefined =
        Number.isSafeInteger(index) && index >= 0 && index < points.length
          ? points[index]
          : undefined;
      if (point === undefined) {
        errors.push(...refuseGeometry("construction", "No such boundary point", {
          path: "$input.body.points", value: index,
        }).errors);
        continue;
      }
      const surface: IAutoMovieSolidSurface | null | undefined = surfaces.get(
        point.chain,
      );
      if (surface === undefined || surface === null) {
        errors.push(...refuseGeometry("construction", surface === null
          ? "Ambiguous boundary authority" : "Missing boundary authority", {
          path: `$input.body.points[${index}].chain`, value: point.chain,
        }).errors);
        continue;
      }
      const [u, v] = point.chart;
      if (!Number.isFinite(u) || !Number.isFinite(v)) {
        errors.push(...refuseGeometry("construction", "Nonfinite boundary chart", {
          path: `$input.body.points[${index}].chart`, value: [u, v],
        }).errors);
        continue;
      }
      const pure: boolean = reusable?.has(surface) === true;
      if (pure) {
        // A camera edit usually preserves traversal. Build the lookup for
        // arbitrary trims only on the first mismatch in certified samples.
        let fact: IConstructionBoundaryFact | undefined = before[next.length];
        if (
          fact?.surface !== surface ||
          !Object.is(fact.u, u) ||
          !Object.is(fact.v, v)
        ) {
          if (known === undefined) {
            known = new Map();
            for (const entry of before) retain(known, entry);
          }
          fact = known.get(surface)?.get(key(u))?.get(key(v));
        }
        if (fact !== undefined) {
          next.push(fact);
          positions.push([...fact.position]);
          continue;
        }
      }
      const sampled: ReturnType<typeof solidSurfacePoint> = solidSurfacePoint(
        surface,
        u,
        v,
      );
      if (sampled.warnings !== undefined)
        (warnings ??= []).push(...sampled.warnings.map(detachConstructionFinding));
      if (!sampled.success) {
        errors.push(...sampled.errors.map(detachConstructionFinding));
        continue;
      }
      if (!sampled.value.every(Number.isFinite)) {
        errors.push(...refuseGeometry("surface", "Nonfinite boundary position", {
          path: `$input.body.points[${index}]`, value: [...sampled.value],
        }).errors);
        continue;
      }
      positions.push([...sampled.value]);
      // Unknown callbacks and warning-bearing samples must run at each occurrence.
      if (pure && sampled.warnings === undefined) {
        const fact: IConstructionBoundaryFact = {
          surface,
          u,
          v,
          position: [...sampled.value],
        };
        retain(known ??= new Map(), fact);
        next.push(fact);
      }
    }
    if (errors.length !== 0)
      return { success: false, value: null, errors, ...(warnings === undefined ? {} : { warnings }) };
    if (ordinal > accepted) {
      roster = current;
      authorities = surfaces;
      prior = next;
      accepted = ordinal;
    }
    return {
      success: true,
      value: positions,
      ...(warnings === undefined ? {} : { warnings }),
    };
  };
}
