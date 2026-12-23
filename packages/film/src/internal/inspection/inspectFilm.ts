import type {
  IAutoMovieCompilerFilm, IAutoMovieCompilerRequest, IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import { bindEdit } from "../binding/bindEdit";
import type { filmQueries } from "../binding/filmQueries";
import { refuse } from "../diagnostics/refuse";
import { playFailure } from "../diagnostics/playFailure";
import type { IEdit } from "../edit-clock/IEdit";
import type { ISpan } from "../edit-clock/ISpan";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { localTime } from "../edit-clock/localTime";
import { spanAt } from "../edit-clock/spanAt";
import type { IShotReader } from "../reader/IShotReader";
import { ProductionReader } from "../reader/ProductionReader";
import { editInstant } from "../reader/editInstant";
import { gridSamples } from "../reader/gridSamples";
import { preparePlay } from "../reader/preparePlay";
import { standalone } from "../reader/standalone";
import { certifyCamera } from "./certifyCamera";
import { inspectSample } from "./inspectSample";
import { inspectionFindings } from "./inspectionFindings";

export function inspectFilm(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  prepare: IAutoMovieCompilerFilm["prepare"],
  check: IAutoMovieCompilerFilm.ICheck,
): ReturnType<IAutoMovieCompilerFilm["inspect"]> {
  const { subject, grid, interval } = check;
  const [start, end] = interval;
  let occurrence: { edit: IEdit; span: ISpan } | undefined;
  let reader: IShotReader;
  function invalid(): ReturnType<typeof refuse> {
    return refuse("film.inspect", "edit", ["interval"], interval, "An available shot or play interval",
      "The requested occurrence or interval is unavailable.", "Select a positive span within one visible play or shot.");
  }
  if (end <= start) return invalid();
  if (subject.type === "current") {
    const bound: ReturnType<typeof bindEdit> = bindEdit(request,
      { type: "sequence-key", sequenceId: subject.sequenceId, scope: subject.scope ?? [] });
    if (!bound.success) return bound;
    const { edit, bindings } = bound.value;
    const index: number = edit.spans.findIndex((item): boolean => item.entry.entryId === subject.entryId);
    const clip = edit.layers.find((item): boolean => item.entry.entryId === subject.entryId);
    const span: ISpan | undefined = edit.spans[index] ?? clip;
    const binding = bindings.get(subject.entryId);
    if (!binding || !span || start < span.entry.activeStart || end > span.entry.activeEnd) return invalid();
    const play: IFilmResult<IShotReader> = preparePlay(request, queries, binding, edit, span, check);
    if (!play.success) return playFailure(clip?.segments ?? index, play);
    occurrence = { edit, span };
    reader = play.value;
  } else if (subject.type === "retained") {
    const production: ReturnType<typeof prepare> = prepare(subject.production);
    if (!production.success) return production;
    if (!(production.value instanceof ProductionReader)) return invalid();
    const edit: IEdit = production.value.bound.edit;
    const index: number | undefined = production.value.entryIndex(subject.entryId);
    const span: ISpan | undefined = index === undefined ? undefined : spanAt(edit, index);
    const play: IShotReader | undefined = production.value.plays.get(subject.entryId);
    if (!play || !span || start < span.entry.activeStart || end > span.entry.activeEnd) return invalid();
    occurrence = { edit, span };
    reader = play;
  } else {
    const shot: IFilmResult<IShotReader> = standalone(request, queries, subject, grid ?? undefined, check);
    if (!shot.success) return shot;
    reader = shot.value;
    if (start < displayTime(reader.binding.range.start) || end > displayTime(reader.binding.range.end)) return invalid();
  }
  function film(t: number): number {
    return occurrence ? displayTime(addTime(occurrence.span.origin,
      localTime(occurrence.span, editInstant(occurrence.edit, t)))) : t;
  }
  const evidence: IAutoMoviePerformanceReader.IEvidence[] = [];
  const samples: IAutoMovieCompilerFilm.ISample[] = [];
  let verdict: IAutoMovieCompilerFilm.IReport["verdict"] = { type: "undecided", representation: check.representation,
    reason: "No continuous law is available for this check and representation." };
  if (grid) {
    const times: ReturnType<typeof gridSamples> = gridSamples(grid, interval, occurrence);
    if (!times.success) return times;
    for (const instant of times.value) samples.push(inspectSample(request, queries, check, reader, instant));
    if (check.terminal) samples.push(inspectSample(request, queries, check, reader,
      { filmSecond: film(end), productionSecond: occurrence ? end : null, origin: { type: "terminal" } }));
    verdict = samples.length ? { type: "sampled" } : { type: "empty" };
  } else if (check.check === "clearance" && check.representation === "proxy") {
    verdict = certifyCamera(request, queries, reader, film(start), film(end), check.terminal === true, evidence);
  } else if (check.check === "exposure") {
    // @todo Exposure is a property of the finished picture. Once the renderer
    // gives the clipped share and the mean luminance of each subject, they are
    // compared with declared limits here and in `inspectSample`.
    verdict = {
      type: "undecided",
      representation: check.representation,
      reason: "No luminance or exposure grading law is available for this check and representation.",
    };
  }
  return { success: true, value: { request: check, verdict, samples, evidence,
    findings: inspectionFindings(check, verdict, samples, evidence) } };
}
