import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieSolidBody,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { solidSurfacePoint } from "../solid-trace/solidSurfacePoint";
import { detachConstructionFinding } from "./detachConstructionFinding";
import type { IConstructionBoundary } from "./IConstructionBoundary";
import type { IConstructionBoundaryFact } from "./IConstructionBoundaryFact";
import type { IConstructionBoundaryReader } from "./IConstructionBoundaryReader";
import { indexConstructionSurfaces } from "./indexConstructionSurfaces";

/**
 * Rebind every index to the current trim publication before considering
 * reuse. Only the world position can survive a changed trim. Face charts,
 * cycle roles and winding must always come from the current publication.
 *
 * Retain at most the last accepted selection. Failed or superseded edits
 * cannot overwrite a successful one. Dropping this reader releases its facts.
 */
export function prepareConstructionBoundary(): IConstructionBoundaryReader {
  let accepted: number = 0;
  let revision: number = 0;
  let prior: ReadonlyMap<number, IConstructionBoundaryFact> | undefined;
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
      current === roster && authorities !== undefined ? authorities : indexConstructionSurfaces(current);
    const points: IAutoMovieSolidBody.IPublishedPoint[] = publication.body.points;
    const positions: AutoMovieVector3Tuple[] = [];
    const errors: IAutoMovieGeometryError[] = [];
    let warnings: IAutoMovieGeometryError[] | undefined;
    let next: Map<number, IConstructionBoundaryFact> | undefined;
    for (const index of indices) {
      const point: IAutoMovieSolidBody.IPublishedPoint | undefined =
        Number.isSafeInteger(index) && index >= 0 && index < points.length ? points[index] : undefined;
      if (point === undefined) {
        errors.push(...refuseGeometry("construction", "No such boundary point", {
          path: "$input.body.points", value: index,
        }).errors);
        continue;
      }
      const surface: IAutoMovieSolidSurface | null | undefined = surfaces.get(point.chain);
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
      const known: IConstructionBoundaryFact | undefined = pure
        ? next?.get(index) ?? before?.get(index) : undefined;
      if (known !== undefined && known.surface === surface &&
        Object.is(u, known.u) && Object.is(v, known.v)) {
        (next ??= new Map()).set(index, known);
        positions.push([...known.position]);
        continue;
      }
      const sampled: ReturnType<typeof solidSurfacePoint> = solidSurfacePoint(surface, u, v);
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
      // Warning-bearing samples must replay their diagnostics on every read.
      if (pure && sampled.warnings === undefined)
        (next ??= new Map()).set(index, { surface, u, v, position: [...sampled.value] });
      positions.push([...sampled.value]);
    }
    if (errors.length !== 0)
      return { success: false, value: null, errors, ...(warnings === undefined ? {} : { warnings }) };
    if (ordinal > accepted) {
      roster = current;
      authorities = surfaces;
      prior = next;
      accepted = ordinal;
    }
    return { success: true, value: positions, ...(warnings === undefined ? {} : { warnings }) };
  };
}
