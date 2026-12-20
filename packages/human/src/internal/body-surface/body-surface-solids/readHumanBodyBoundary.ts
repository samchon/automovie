import { AutoMovieGeometrySolidMeshTessellate } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyTree,
  IAutoMovieLoftChain,
  IAutoMovieResult,
  IAutoMovieSolidBody,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { humanResultFailure } from "../../result/humanResultFailure";
import type { HumanBodyBoundaryRequest } from "./HumanBodyBoundaryRequest";
import type { IHumanBodyBoundary } from "./IHumanBodyBoundary";
import type { IHumanBodyBoundarySampler } from "./IHumanBodyBoundarySampler";

/**
 * Expand each traversal in its own order. Preserve the emitted supplier's
 * chart even when the incident face uses a different parameterization.
 * Collect independent admission failures before returning any geometry.
 */
export function readHumanBodyBoundary(
  publication: IAutoMovieHumanBodyTree.IOutput,
  requests: readonly HumanBodyBoundaryRequest[],
  owner: (name: string) => IAutoMovieLoftChain | null | undefined,
  bind: (
    chain: IAutoMovieLoftChain,
  ) => IAutoMovieResult<IAutoMovieSolidSurface, IAutoMovieGeometryError, null>,
  sample?: IHumanBodyBoundarySampler,
  reusable?: ReadonlySet<IAutoMovieLoftChain>,
): IAutoMovieResult<IHumanBodyBoundary, IAutoMovieGeometryError, null> {
  const points: IHumanBodyBoundary["points"][number][] = [];
  const cycles: IHumanBodyBoundary["cycles"][number][] = [];
  if (requests.length === 0)
    return { success: true, value: { points, cycles } };
  const body: IAutoMovieSolidBody.IPublished = publication.body;
  const indices: number[] = [];
  const errors: IAutoMovieGeometryError[] = [];
  let warnings: IAutoMovieGeometryError[] | undefined;
  const surfaces: Map<string, IAutoMovieSolidSurface> = new Map();
  let failed: Set<string> | undefined;
  let certified: Set<IAutoMovieSolidSurface> | undefined;
  for (const request of requests) {
    if (request.publication !== publication)
      reject("Stale trim publication.", "publication", request.index, "the current output");
    else if (request.type === "point") {
      if (body.points[request.index] !== request.point)
        reject("Changed boundary point.", "point", request.index, "the published point");
      else select(request.index);
    } else {
      const face: IAutoMovieSolidBody.IPublishedFace | undefined = body.faces[request.face];
      if (face?.[request.role]?.[request.index] !== request.cycle)
        reject("Changed boundary cycle.", request.role, request.index, "the published cycle");
      else if (request.cycle.points.length !== request.cycle.chart.length)
        reject("Inconsistent cycle.", request.role, request.index, "paired points and chart");
      else {
        cycles.push(request);
        for (const index of request.cycle.points) select(index);
      }
    }
  }
  if (indices.length !== 0 && errors.length === 0) {
    if (sample === undefined) direct();
    else delegated(sample);
  }
  const findings: { warnings?: IAutoMovieGeometryError[] } = warnings === undefined
    ? {}
    : { warnings };
  return errors.length === 0
    ? { success: true, value: { points, cycles }, ...findings }
    : { success: false, value: null, errors, ...findings };

  function delegated(reader: IHumanBodyBoundarySampler): void {
    const result: ReturnType<IHumanBodyBoundarySampler> = reader(
      { body, surfaces: [...surfaces.values()] },
      indices,
      certified,
    );
    collect(result.warnings);
    if (!result.success) errors.push(...result.errors);
    else if (result.value.length !== indices.length)
      reject("Changed sample count.", "points", result.value.length, "one position per demand");
    else for (const [i, index] of indices.entries()) {
      const source: IAutoMovieSolidBody.IPublishedPoint = body.points[index]!;
      append(index, source, owner(source.chain)!, result.value[i]!);
    }
  }

  function reject(
    reason: string,
    path: string,
    value: number,
    expected: string,
  ): void {
    errors.push(
      ...humanResultFailure(reason, path, value, expected, "construction").errors,
    );
  }

  function collect(
    input: readonly IAutoMovieGeometryError[] | undefined,
  ): void {
    if (input !== undefined && input.length !== 0)
      (warnings ??= []).push(...input);
  }

  function append(
    index: number, source: IAutoMovieSolidBody.IPublishedPoint,
    chain: IAutoMovieLoftChain, position: AutoMovieVector3Tuple,
  ): boolean {
    if (!position.every(Number.isFinite)) {
      reject(
        "Nonfinite boundary position.",
        `points[${index}]`,
        index,
        "a finite position",
      );
      return false;
    }
    points.push({ index, source, chain, position });
    return true;
  }

  function select(index: number): void {
    const source: IAutoMovieSolidBody.IPublishedPoint | undefined =
      Number.isSafeInteger(index) && index >= 0
        ? body.points[index]
        : undefined;
    const chain: IAutoMovieLoftChain | null | undefined =
      source === undefined ? undefined : owner(source.chain);
    if (source === undefined || !chain) {
      reject(
        "Missing or ambiguous boundary supplier.",
        "points",
        index,
        "one emitted chain",
      );
      return;
    }
    const [station, phase]: [number, number] = source.chart;
    if (!Number.isFinite(station) || !Number.isFinite(phase)) {
      reject(
        "Nonfinite boundary chart.",
        `points[${index}].chart`,
        index,
        "finite coordinates",
      );
      return;
    }
    if (failed?.has(chain.name)) return;
    if (!surfaces.has(chain.name)) {
      const made: ReturnType<typeof bind> = bind(chain);
      collect(made.warnings);
      if (!made.success) {
        errors.push(...made.errors);
        (failed ??= new Set()).add(chain.name);
        return;
      }
      surfaces.set(chain.name, made.value);
      if (reusable?.has(chain)) (certified ??= new Set()).add(made.value);
    }
    indices.push(index);
  }

  function direct(): void {
    let known: Map<number, AutoMovieVector3Tuple> | undefined;
    for (const index of indices) {
      const source: IAutoMovieSolidBody.IPublishedPoint = body.points[index]!;
      const chain: IAutoMovieLoftChain = owner(source.chain)!;
      const surface: IAutoMovieSolidSurface = surfaces.get(source.chain)!;
      const [station, phase]: [number, number] = source.chart;
      const cached: AutoMovieVector3Tuple | undefined = known?.get(index);
      if (cached !== undefined) {
        points.push({ index, source, chain, position: [...cached] });
        continue;
      }
      const result: ReturnType<typeof AutoMovieGeometrySolidMeshTessellate.point> =
        AutoMovieGeometrySolidMeshTessellate.point(surface, station, phase);
      collect(result.warnings);
      if (!result.success) {
        errors.push(...result.errors);
        continue;
      }
      const position: AutoMovieVector3Tuple = [...result.value];
      if (append(index, source, chain, position) &&
          result.warnings === undefined && certified?.has(surface))
        (known ??= new Map()).set(index, position);
    }
  }
}
