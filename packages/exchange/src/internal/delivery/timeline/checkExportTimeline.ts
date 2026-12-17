import type {
  IAutoMovieDeliveredCutEntry,
  IAutoMovieExportError,
  IAutoMovieExportTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieSequenceEntry,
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

  if (cut.length === 0 || cut.length !== sequence.shots.length)
    errors.push(
      exportError(
        "binding",
        "cut",
        cut.length,
        `${Math.max(1, sequence.shots.length)} rows`,
        "The delivered rows and the sequence describe different cuts.",
        "Pass the sequence the render drew.",
      ),
    );
  let next: number = 0;
  for (const [index, row] of cut.entries()) {
    const entry: IAutoMovieSequenceEntry | undefined = sequence.shots[index];
    const before: IAutoMovieDeliveredCutEntry | undefined = cut[index - 1];
    if (entry === undefined) break;
    const overlap: number = entry.transition?.duration ?? 0;
    if (
      row.entry !== index ||
      row.shot !== entry.shot ||
      (row.playbackRate ?? 1) !== (entry.playbackRate ?? 1) ||
      (before === undefined
        ? entry.transition !== null
        : Math.abs(before.start + before.played - row.start - overlap) >
          SECOND_ROUNDOFF)
    )
      errors.push(
        exportError(
          "binding",
          `cut[${index}]`,
          row.shot,
          `entry ${index} of the admitted sequence`,
          "The delivered row does not play this sequence entry.",
          "Admit the sequence with AutoMovieCoreEditorial.cutSequence and pass the rows its render reported.",
        ),
      );
    const [first, end]: [number, number] = row.liveFrames;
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
