import type {
  IAutoMovieCompilerFilm,
  IAutoMovieExportError,
  IAutoMovieExportTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieSequenceDisplay,
  IAutoMovieTransition,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";

/** Seconds below which two output times of one cut differ only by roundoff. */
const SECOND_ROUNDOFF: number = 1e-6;

/**
 * List why a cut cannot be written: another schema family, a rate that is not
 * a ratio of positive whole numbers, rows that do not belong to the sequence,
 * rows that do not tile the film, or a media path that leaves the delivery.
 */
export function checkExportTimeline(
  props: IAutoMovieExportTimeline,
): IAutoMovieExportError[] {
  const errors: IAutoMovieExportError[] = [];
  const { cut, sequence, media }: IAutoMovieExportTimeline = props;
  if (props.schema !== "0.18.1")
    errors.push(
      exportError(
        "policy",
        "schema",
        props.schema,
        "0.18.1",
        "The writer knows the schema versions of one OpenTimelineIO release.",
        'Request schema "0.18.1".',
      ),
    );

  function checkRate(rate: IAutoMovieProductionFrameRate, path: string): void {
    for (const key of ["numerator", "denominator"] as const)
      if (!Number.isSafeInteger(rate[key]) || rate[key] < 1)
        errors.push(
          exportError(
            "interval",
            `${path}.${key}`,
            rate[key],
            "a positive whole number",
            "The exact frame rate is a ratio of two positive whole numbers.",
            "Pass the rate the render reported.",
          ),
        );
  }
  function checkPath(path: string, at: string): void {
    if (
      path.length === 0 ||
      /^[/\\]|^[a-z][a-z0-9+.-]*:|\\/iu.test(path) ||
      path.split("/").includes("..")
    )
      errors.push(
        exportError(
          "resource",
          at,
          path,
          "a relative path below the timeline file",
          "The timeline keeps finding its media only when both move together.",
          "Name the file relative to the timeline, with forward slashes.",
        ),
      );
  }
  checkRate(props.frameRate, "frameRate");
  if (media.type === "delivered") checkPath(media.path, "media.path");
  else
    for (const [id, shot] of Object.entries(media.shots))
      if (shot !== null) {
        const at: string = `media.shots[${JSON.stringify(id)}]`;
        checkPath(shot.path, `${at}.path`);
        checkRate(shot.frameRate, `${at}.frameRate`);
      }

  if (cut.length === 0 || cut.length !== sequence.entries.length)
    errors.push(
      exportError(
        "binding",
        "cut",
        cut.length,
        `${Math.max(1, sequence.entries.length)} rows`,
        "The delivered rows and the sequence describe different cuts.",
        "Pass the sequence the render drew.",
      ),
    );
  let next: number = 0;
  for (const [index, row] of cut.entries()) {
    const entry: IAutoMovieSequenceDisplay.IEntry | undefined =
      sequence.entries[index];
    const before: IAutoMovieCompilerFilm.ICutEntry | undefined = cut[index - 1];
    if (entry === undefined) break;
    const incoming: Omit<IAutoMovieTransition, "location"> | null =
      before?.type === "play" ? before.play.transition : null;
    const sameSpan: boolean =
      row.type === entry.type &&
      row.entryId === entry.entryId &&
      close(row.start, entry.start) &&
      close(row.end, entry.end) &&
      close(row.activeStart, entry.activeStart) &&
      close(row.activeEnd, entry.activeEnd) &&
      row.start < row.end &&
      (before === undefined
        ? close(row.start, 0) && close(row.activeStart, row.start)
        : close(before.end, row.start) &&
          close(row.start - row.activeStart, incoming?.inOffset ?? 0) &&
          close(before.activeEnd - before.end, incoming?.outOffset ?? 0));
    const sameBody: boolean =
      row.type === "gap" && entry.type === "gap"
        ? row.frames === entry.frames &&
          Number.isSafeInteger(row.frames) &&
          row.frames > 0 &&
          incoming === null &&
          close(row.activeStart, row.start) &&
          close(row.activeEnd, row.end)
        : row.type === "play" && entry.type === "play"
          ? row.play.shotId === entry.play.shotId &&
            row.play.playbackRate === entry.play.playbackRate &&
            Number.isFinite(row.play.playbackRate) &&
            row.play.playbackRate > 0 &&
            sameRange(row.play.central, entry.play.central) &&
            sameRange(row.play.trim, entry.play.trim) &&
            close(row.play.played, entry.play.played) &&
            sameTransition(row.play.transition, entry.play.transition) &&
            close(
              row.activeEnd - row.end,
              entry.play.transition?.outOffset ?? 0,
            ) &&
            (entry.play.transition === null ||
              (sequence.entries[index + 1]?.type === "play" &&
                entry.play.transition.inOffset >= 0 &&
                entry.play.transition.outOffset >= 0 &&
                entry.play.transition.inOffset +
                  entry.play.transition.outOffset >
                  0 &&
                Number.isFinite(
                  entry.play.transition.inOffset +
                    entry.play.transition.outOffset,
                )))
          : false;
    if (!sameSpan || !sameBody)
      errors.push(
        exportError(
          "binding",
          `cut[${index}]`,
          row.type === "play" ? row.play.shotId : row.entryId,
          `entry ${index} of the admitted sequence`,
          "The delivered row does not play this sequence entry.",
          "Pass the admitted sequence and the rows its render reported.",
        ),
      );
    const [first, end]: readonly [number, number] = row.liveFrames;
    if (first !== next || !Number.isSafeInteger(end) || end < first)
      errors.push(
        exportError(
          "interval",
          `cut[${index}].liveFrames`,
          first,
          `frames from ${next}`,
          "The rows must cover the film's frames once, in order.",
          "Pass the rows the render reported unchanged.",
        ),
      );
    next = end;
  }
  return errors;
}

/** Whether two finite times agree within output roundoff. */
function close(a: number, b: number): boolean {
  return (
    Number.isFinite(a) &&
    Number.isFinite(b) &&
    Math.abs(a - b) <= SECOND_ROUNDOFF
  );
}

/** Whether two resolved source ranges agree within output roundoff. */
function sameRange(
  a: IAutoMovieSequenceDisplay.IRange,
  b: IAutoMovieSequenceDisplay.IRange,
): boolean {
  return (
    close(a.start, b.start) &&
    close(a.end, b.end) &&
    close(a.duration, b.duration)
  );
}

/** Whether two outgoing transitions agree within output roundoff. */
function sameTransition(
  a: Omit<IAutoMovieTransition, "location"> | null,
  b: Omit<IAutoMovieTransition, "location"> | null,
): boolean {
  return (
    a === b ||
    (a !== null &&
      b !== null &&
      a.kind === b.kind &&
      close(a.inOffset, b.inOffset) &&
      close(a.outOffset, b.outOffset))
  );
}
