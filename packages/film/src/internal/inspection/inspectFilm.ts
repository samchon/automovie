import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IBoundEdit } from "../binding/IBoundEdit";
import { bindEdit } from "../binding/bindEdit";
import type { filmQueries } from "../binding/filmQueries";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { publish } from "../diagnostics/publish";
import type { IEdit } from "../edit-clock/IEdit";
import type { ISpan } from "../edit-clock/ISpan";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { localTime } from "../edit-clock/localTime";
import { spanAt } from "../edit-clock/spanAt";
import { spanSegments } from "../edit-clock/spanSegments";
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
  const found: IFindings = { errors: [], warnings: [] };
  function nothing(): ReturnType<IAutoMovieCompilerFilm["inspect"]> {
    return publish<IAutoMovieCompilerFilm.IReport>(
      conclude<IAutoMovieCompilerFilm.IReport | null>(null, found),
    );
  }
  function invalid(): ReturnType<IAutoMovieCompilerFilm["inspect"]> {
    found.errors.push(
      filmFinding(
        "film.inspect",
        "edit",
        ["interval"],
        interval,
        "An available shot or play interval",
        "The requested occurrence or interval is unavailable.",
        "Select a positive span within one visible play or shot.",
      ),
    );
    return nothing();
  }
  if (end <= start) return invalid();
  if (subject.type === "current") {
    const bound: IBoundEdit | null = gather(
      found,
      bindEdit(request, {
        type: "sequence-key",
        sequenceId: subject.sequenceId,
        scope: subject.scope ?? [],
      }),
    );
    if (!bound) return nothing();
    const { edit, bindings } = bound;
    const span: ISpan | undefined = [...edit.spans, ...edit.layers].find(
      ({ entry }): boolean => entry.entryId === subject.entryId,
    );
    const binding = bindings.get(subject.entryId);
    if (
      !binding ||
      !span ||
      start < span.entry.activeStart ||
      end > span.entry.activeEnd
    )
      return invalid();
    const play: IShotReader | null = gather(
      found,
      preparePlay(request, queries, binding, edit, span, check),
      spanSegments(span),
    );
    if (!play) return nothing();
    occurrence = { edit, span };
    reader = play;
  } else if (subject.type === "retained") {
    const production: IAutoMovieProductionReader | null = gather(
      found,
      prepare(subject.production),
    );
    if (!production) return nothing();
    if (!(production instanceof ProductionReader)) return invalid();
    const edit: IEdit = production.bound.edit;
    const index: number | undefined = production.entryIndex(subject.entryId);
    const span: ISpan | undefined = index === undefined
      ? undefined
      : spanAt(edit, index);
    const play: IShotReader | undefined = production.plays.get(subject.entryId);
    if (
      !play ||
      !span ||
      start < span.entry.activeStart ||
      end > span.entry.activeEnd
    )
      return invalid();
    occurrence = { edit, span };
    reader = play;
  } else {
    const shot: IShotReader | null = gather(
      found,
      standalone(request, queries, subject, grid ?? undefined, check),
    );
    if (!shot) return nothing();
    reader = shot;
    if (
      start < displayTime(reader.binding.range.start) ||
      end > displayTime(reader.binding.range.end)
    )
      return invalid();
  }
  function film(t: number): number {
    return occurrence
      ? displayTime(
          addTime(
            occurrence.span.origin,
            localTime(occurrence.span, editInstant(occurrence.edit, t)),
          ),
        )
      : t;
  }
  const evidence: IAutoMoviePerformanceReader.IEvidence[] = [];
  const samples: IAutoMovieCompilerFilm.ISample[] = [];
  let verdict: IAutoMovieCompilerFilm.IReport["verdict"] = {
    type: "undecided",
    representation: check.representation,
    reason: "No continuous law is available for this check and representation.",
  };
  if (grid) {
    const times: ReturnType<typeof gridSamples>["value"] = gather(
      found,
      gridSamples(grid, interval, occurrence),
    );
    if (!times) return nothing();
    for (const instant of times)
      samples.push(inspectSample(request, queries, check, reader, instant));
    if (check.terminal) samples.push(inspectSample(request, queries, check, reader,
      { filmSecond: film(end), productionSecond: occurrence ? end : null, origin: { type: "terminal" } }));
    verdict = samples.length ? { type: "sampled" } : { type: "empty" };
  } else if (check.check === "clearance" && check.representation === "proxy") {
    verdict =
      certifyCamera(request, queries, reader, film(start), film(end), check.terminal === true, evidence);
  } else if (check.check === "exposure") {
    verdict = {
      type: "undecided",
      representation: check.representation,
      reason: "Exposure is measured in drawn frames, so it is decided on a sample grid only.",
    };
  }
  return publish<IAutoMovieCompilerFilm.IReport>(
    conclude<IAutoMovieCompilerFilm.IReport | null>(
      {
        request: check,
        verdict,
        samples,
        evidence,
        findings: inspectionFindings(check, verdict, samples, evidence),
      },
      found,
    ),
  );
}
