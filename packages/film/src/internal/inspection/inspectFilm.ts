import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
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
import { prepareExposureLookup } from "../exposure/prepareExposureLookup";
import type { IShotReader } from "../reader/IShotReader";
import { ProductionReader } from "../reader/ProductionReader";
import { editInstant } from "../reader/editInstant";
import { gridSamples } from "../reader/gridSamples";
import { preparePlay } from "../reader/preparePlay";
import { standalone } from "../reader/standalone";
import { namedBodies } from "../staged/namedBodies";
import { prepareStages } from "../staged/prepareStages";
import type { IPreparedInspectionContext } from "./IPreparedInspectionContext";
import { inspectSample } from "./inspectSample";
import { inspectionFindings } from "./inspectionFindings";

/**
 * Judge a check at the frames that are seen: those of the grid, else those of the
 * edit, or 24 a second for a shot alone.
 *
 * What happens between two frames is in no picture, so the report says that it was
 * sampled and proves nothing about the time between.
 */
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
      bindEdit(
        request,
        {
          type: "sequence-key",
          sequenceId: subject.sequenceId,
          scope: subject.scope ?? [],
        },
        { mode: "clock", entryId: subject.entryId },
      ),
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
      preparePlay(
        request,
        prepareStages(request),
        queries,
        binding,
        edit,
        span,
        check,
      ),
      spanSegments(span),
    );
    if (!play) return nothing();
    occurrence = { edit, span };
    reader = play;
  } else if (subject.type === "retained") {
    const production: IAutoMovieProductionReader | null = gather<IAutoMovieProductionReader>(
      found,
      subject.production instanceof ProductionReader
        ? conclude<ProductionReader | null>(subject.production, subject.production.preparationFindings)
        : prepare(subject.production),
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
      standalone(request, queries, subject, grid ?? FRAMES, check),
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
  const samples: IAutoMovieCompilerFilm.ISample[] = [];
  const times: ReturnType<typeof gridSamples>["value"] = gather(
    found,
    gridSamples(
      grid ?? (occurrence ? { origin: 0, rate: occurrence.edit.display.rate } : FRAMES),
      interval,
      occurrence,
    ),
  );
  if (!times) return nothing();
  // A retained check can use a different grid from the push. Report each
  // additional layout once, including the left limit of the terminal sample.
  if (check.check === "clearance" || check.check === "visibility") {
    const seen = new Set(reader.pushLinks);
    function include(second: number, side: "left" | "right"): void {
      const result = reader.staged.links(second, side);
      if (seen.has(result)) return;
      seen.add(result);
      gather(found, result);
    }
    for (const { filmSecond } of times) include(filmSecond, "right");
    if (check.terminal) include(film(end), "left");
  }
  const region = reader.binding.shot.subjects.find(
    (item): boolean => item.id === check.target,
  );
  const prepared: IPreparedInspectionContext = {
    region,
    ...(check.check === "exposure" && check.exposure
      ? { exposureLookup: prepareExposureLookup(check.exposure) }
      : {}),
    ...(check.check === "visibility" || check.check === "clearance"
      ? {
          excluded: new Set(
            [
              ...namedBodies(
                check.check === "visibility" ? region?.frames : undefined,
              ),
            ].flatMap((id) => reader.staged.names.bodies.get(id) ?? []),
          ),
        }
      : {}),
  };
  const seenFindings: Set<string> = new Set();
  for (const instant of times)
    samples.push(inspectSample(check, reader, instant, prepared, found, seenFindings));
  if (check.terminal) samples.push(inspectSample(check, reader,
    { filmSecond: film(end), productionSecond: occurrence ? end : null, origin: { type: "terminal" } }, prepared, found, seenFindings));
  return publish<IAutoMovieCompilerFilm.IReport>(
    conclude<IAutoMovieCompilerFilm.IReport | null>(
      {
        request: check,
        verdict: samples.length ? { type: "sampled" } : { type: "empty" },
        samples,
        findings: inspectionFindings(check, samples),
      },
      found,
    ),
  );
}

/** The frames of a shot that stands in no edit. */
const FRAMES: IAutoMovieCompilerFilm.IGrid = {
  origin: 0,
  rate: { numerator: 24, denominator: 1 },
};
