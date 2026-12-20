import { AutoMovieGeometryLoftChain } from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultFailure } from "../result/humanResultFailure";
import type { IHumanAnatomicalChart } from "./IHumanAnatomicalChart";
import type { IHumanAnatomicalCharts } from "./IHumanAnatomicalCharts";
import type { IHumanAnatomicalSource } from "./IHumanAnatomicalSource";
import type { IHumanLoftDomain } from "./IHumanLoftDomain";
import { humanAnatomicalPhaseContains } from "./humanAnatomicalPhaseContains";

/**
 * Bind a registered occurrence to the exact prepared loft of this generation.
 * A fresh publication can replace the maps after binding. The original loft
 * stays with this reader. No cut, trim, mesh or joint pose is evaluated.
 */
export function prepareHumanAnatomicalChart(
  build: IHumanAnatomicalCharts,
  source: IHumanAnatomicalSource,
): IAutoMovieResult<IHumanAnatomicalChart, IAutoMovieGeometryError, null> {
  const occurrence: ReturnType<IHumanAnatomicalCharts["occurrences"]["get"]> =
    build.occurrences.get(source);
  if (occurrence === undefined || source.domain.type !== "loft")
    return humanResultFailure("Missing chart occurrence.", "source", source.ordinal, "a registered loft");
  const { declaration }: typeof occurrence = occurrence;
  const part: IAutoMovieViewPart | undefined = build.sources.get(
    declaration.source,
  );
  if (part !== occurrence.part || part.name !== declaration.name)
    return humanResultFailure("Missing chart definition.", "source", source.ordinal, "the declared part");
  const loft: IAutoMovieViewLoft.IResult | undefined = build.lofts.get(part);
  if (loft !== occurrence.loft || loft.surface === null)
    return humanResultFailure("Missing generating surface.", "source", source.ordinal, "the prepared loft");
  const domain: IHumanLoftDomain = source.domain;
  const surface: IAutoMovieSolidSurface = loft.surface;
  const chain: IAutoMovieLoftChain | null = loft.chain;
  const lower: number = Math.max(
    domain.station[0],
    surface.domain?.[0] ?? -Infinity,
  );
  const upper: number = Math.min(
    domain.station[1],
    surface.domain?.[1] ?? Infinity,
  );
  if (!(lower <= upper))
    return humanResultFailure("Disjoint chart domains.", "source", source.ordinal, "a common station");
  return {
    success: true,
    value: { declaration, diagnostics: loft.diagnostics, point, section },
  };

  /** Strict admission precedes Core's endpoint handling. */
  function outside(station: number): boolean {
    return !Number.isFinite(station) || station < lower || station > upper;
  }

  /** Point0 takes priority even at a pole without a regular differential. */
  function point(
    station: number,
    phase: number,
  ): ReturnType<IHumanAnatomicalChart["point"]> {
    if (outside(station))
      return humanResultFailure("Station outside chart.", "station", station, "a station on this source");
    if (!humanAnatomicalPhaseContains(domain, phase))
      return humanResultFailure("Phase outside chart.", "phase", phase, "a phase on this source");
    if (surface.point !== undefined) {
      const result: ReturnType<IHumanAnatomicalChart["point"]> = surface.point(
        station,
        phase,
      );
      if (!result.success) return result;
      return { ...result, value: [...result.value] };
    }
    const jet: ReturnType<IAutoMovieSolidSurface["jet"]> = surface.jet(
      station,
      phase,
    );
    if (!jet.success) return jet;
    return { ...jet, value: [...jet.value.p] };
  }

  /** Capture each input once and prepare the section once for all its phases. */
  function section(
    station: number,
    phases: readonly number[],
  ): ReturnType<IHumanAnatomicalChart["section"]> {
    if (outside(station))
      return humanResultFailure("Station outside chart.", "station", station, "a station on this source");
    const captured: number[] = [];
    for (const phase of phases) {
      if (!humanAnatomicalPhaseContains(domain, phase))
        return humanResultFailure("Phase outside chart.", `phases[${captured.length}]`, phase, "a phase on this source");
      captured.push(phase);
    }
    if (captured.length === 0) return { success: true, value: [] };
    if (chain === null)
      return humanResultFailure("Missing section chain.", "station", station, "a prepared chain");
    // Core's ring owns its returned array and each figure point for these
    // native conic lofts. Do not retain them in the source or the reader.
    return AutoMovieGeometryLoftChain.ring(chain, station, captured);
  }
}
