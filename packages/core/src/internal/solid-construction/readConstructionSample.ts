import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { bounds } from "../loft/engineLoftCapSource/bounds";
import { ring } from "../loft/engineLoftChain/ring";
import { solidSurfacePoint } from "../solid-trace/solidSurfacePoint";
import type { IConstructionAnswer } from "./IConstructionAnswer";
import type { IConstructionSample } from "./IConstructionSample";
import type { IConstructionSourceSlot } from "./IConstructionSourceSlot";
import type { IRealizationProfiler } from "./IRealizationProfiler";
import type { IRealizeConstructionProps } from "./IRealizeConstructionProps";
import { detachConstructionFinding } from "./detachConstructionFinding";
import { detachConstructionSample } from "./detachConstructionSample";
import { partConstructionViews } from "./partConstructionViews";
import { resolveConstructionLoft } from "./resolveConstructionLoft";

/** Resolve the generating loft only for a declared, requested chart. */
export function readConstructionSample(
  request: IConstructionSample,
  slot: IConstructionSourceSlot,
  props: Pick<IRealizeConstructionProps, "sources" | "lofts">,
  profiler: IRealizationProfiler | undefined,
): IConstructionAnswer {
  const { source, station } = request;
  if (!Number.isFinite(station) || (request.type === "section"
    ? request.phases.some((phase: number): boolean => !Number.isFinite(phase))
    : !Number.isFinite(request.phase)))
    return {
      request, diagnostics: [], type: request.type,
      result: refuseGeometry("surface", "Chart coordinates must be finite", { value: request }),
    };
  if (slot.result === undefined) {
    if (!slot.declared)
      slot.result = refuseGeometry("construction", "Source occurrence is absent from the tree", {
        path: "$input.source", value: source.name,
      });
    else {
      try {
        const part: ReturnType<typeof partConstructionViews> = partConstructionViews(
          source,
          props.sources,
        );
        slot.result = part.success
          ? { success: true, value: resolveConstructionLoft(source.name, part.value, props, profiler) }
          : part;
      } catch (error: unknown) {
        slot.result = refuseGeometry("surface", error instanceof Error ? error.message : String(error), {
          path: "$input.root", value: source.name,
        });
      }
    }
  }
  const loft: NonNullable<IConstructionSourceSlot["result"]> = slot.result;
  const base: Pick<IConstructionAnswer, "request" | "diagnostics"> = {
    request,
    diagnostics: loft.success ? loft.value.diagnostics.map((diagnostic) => ({
      ...diagnostic,
      ...(diagnostic.findings === undefined ? {} : {
        findings: diagnostic.findings.map(detachConstructionFinding),
      }),
    })) : [],
  };
  if (!loft.success)
    return { ...base, type: request.type, result: structuredClone(loft) };
  const { chain, surface } = loft.value;
  // Retained caps extend beyond the first and last positive layer. A sampler
  // may tolerate rounding beyond a layer, but a chart query may not.
  const domain: IAutoMovieSolidSurface["domain"] = surface?.domain;
  const interval: [number, number] | undefined =
    chain !== null && (request.type === "section" || domain === undefined)
      ? bounds(chain)
      : undefined;
  if ((domain !== undefined && (station < domain[0] || station > domain[1])) ||
    (interval !== undefined &&
      (station < interval[0] ||
      station > interval[1])))
    return {
      ...base, type: request.type,
      result: refuseGeometry("surface", "The source has no surface at this station", { value: station }),
    };
  if (request.type === "section")
    return {
      ...base, type: "section",
      result: chain === null
        ? refuseGeometry("surface", "The source has no admitted chain", { value: source.name })
        : detachConstructionSample(ring(chain, station, request.phases), (
          points,
        ) =>
            points.map((point) => [...point]),
          ),
    };
  if (surface === null)
    return {
      ...base, type: request.type,
      result: refuseGeometry("surface", "The source has no surface at this station", { value: station }),
    };
  return request.type === "point"
    ? {
        ...base,
        type: "point",
        result: detachConstructionSample(
          solidSurfacePoint(surface, station, request.phase),
          (point) => [...point],
        ),
      }
    : {
        ...base,
        type: "jet",
        result: detachConstructionSample(
          surface.jet(station, request.phase),
          ({ p, u, v, uu, uv, vv }) => ({
            p: [...p],
            u: [...u],
            v: [...v],
            uu: [...uu],
            uv: [...uv],
            vv: [...vv],
          }),
        ),
      };
}
