import type {
  IAutoMovieConstruction,
  IAutoMovieConstructionSource,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import type { IConstructionAnswer } from "./IConstructionAnswer";
import type { IConstructionOutput } from "./IConstructionOutput";
import type { IConstructionQuery } from "./IConstructionQuery";
import type { IConstructionSample } from "./IConstructionSample";
import type { IConstructionSelection } from "./IConstructionSelection";
import type { IConstructionSourceSlot } from "./IConstructionSourceSlot";
import type { IConstructionVertexTrace } from "./IConstructionVertexTrace";
import type { IRealizationProfiler } from "./IRealizationProfiler";
import type { IRealizeConstructionProps } from "./IRealizeConstructionProps";
import { admitConstruction } from "./admitConstruction";
import { createRealizationProfiler } from "./createRealizationProfiler";
import { detachConstructionBody } from "./detachConstructionBody";
import { readConstructionSample } from "./readConstructionSample";
import { readConstructionVertices } from "./readConstructionVertices";
import { realizeConstruction } from "./realizeConstruction";

/**
 * Resolve a batch in one immutable invocation. Body consumers execute first
 * so existing attachment, diagnostic and rollback order stays intact.
 * Generating samples reuse the exact pre-override loft, including when a
 * later operation discarded its attachment. No sample certifies containment.
 *
 * @throws {Error} For unknown request kinds, structural or requested grid
 *   admission failures.
 */
export function queryConstruction(
  construction: IAutoMovieConstruction,
  props: Omit<IRealizeConstructionProps, "skin">,
  requests: IConstructionQuery,
): IConstructionOutput {
  const slots: Map<IAutoMovieConstructionSource, IConstructionSourceSlot> = new Map();
  const samples: IConstructionSample[] = [];
  let invalid: string[] | undefined;
  let skin: boolean = false;
  let capture: boolean = false;
  for (const [index, sample] of requests.samples.entries()) {
    const { type } = sample;
    if (type !== "point" && type !== "jet" && type !== "section") {
      (invalid ??= []).push(`Unknown construction sample at samples[${index}]`);
      continue;
    }
    const source: IAutoMovieConstructionSource = sample.source;
    const station: number = sample.station;
    samples.push(
      type === "section"
        ? { type, source, station, phases: [...sample.phases] }
        : { type, source, station, phase: sample.phase },
    );
    if (!slots.has(source)) slots.set(source, { declared: false });
  }
  for (const [index, type] of requests.body.entries())
    if (type === "mesh") skin = true;
    else if (type === "boundary") capture = true;
    else (invalid ??= []).push(`Unknown construction demand at body[${index}]`);
  if (invalid !== undefined) throw new Error(invalid.join("\n"));
  let realization: IConstructionOutput["realization"] = null;
  const vertices: readonly number[] | undefined = requests.vertices?.slice();
  const trace: IConstructionVertexTrace | undefined = vertices?.length
    ? { authorities: [], sources: new WeakMap(), boundary: new Map() }
    : undefined;
  if (trace !== undefined) skin = true;
  const selection: IConstructionSelection = { slots, skin, capture, trace };
  if (skin || capture)
    realization = realizeConstruction(construction, props, selection);
  else {
    const admitted: ReturnType<typeof admitConstruction> = admitConstruction(
      construction.root,
      slots,
    );
    if (!admitted.success) throw new Error(readGeometryFailureReason(admitted));
  }
  const profiler: IRealizationProfiler | undefined = samples.length === 0 || props.profile === undefined
    ? undefined
    : createRealizationProfiler(props.profile);
  return {
    ...(vertices === undefined ? {} : {
      vertices: trace !== undefined && realization !== null
        ? readConstructionVertices(realization, trace, vertices)
        : [],
    }),
    boundary: capture && realization !== null
      ? {
          body: detachConstructionBody(realization.body),
          surfaces: realization.surfaces.slice(),
        }
      : null,
    samples: samples.map((request: IConstructionSample): IConstructionAnswer =>
      readConstructionSample(request, slots.get(request.source)!, props, profiler),
    ),
    realization,
  };
}
