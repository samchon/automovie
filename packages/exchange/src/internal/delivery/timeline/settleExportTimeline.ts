import type {
  IAutoMovieCompilerFilm,
  IAutoMovieExportError,
  IAutoMovieExportTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieSequenceDisplay,
  IAutoMovieTransition,
} from "@automovie/interface";

import { roundoff } from "../../roundoff";
import { exportError } from "../admission/exportError";
import { settleTimelineRow } from "./settleTimelineRow";

/**
 * Settle what a cut can be written from, and tell each fault with what is written instead.
 *
 * The delivered rows decide the cut, so one that differs from the sequence is written as
 * it was rendered. Rows are laid end to end, a rate that is no ratio of positive whole
 * numbers gives way to the sequence's, and a path is written as it stands. Null when the
 * cut has no row or no rate.
 */
export function settleExportTimeline(
  props: IAutoMovieExportTimeline,
  errors: IAutoMovieExportError[],
): IAutoMovieExportTimeline | null {
  const { sequence, media }: IAutoMovieExportTimeline = props;
  const cut: IAutoMovieCompilerFilm.ICutEntry[] = [];
  // A time of the cut sums the lengths and handles of up to all rows before it.
  const longest: number = props.cut.at(-1)?.activeEnd ?? 0;
  const operations: number = 4 * (props.cut.length + 2);
  const usable: boolean = whole(props.frameRate);
  const frameRate: IAutoMovieProductionFrameRate | null = usable
    ? props.frameRate
    : whole(sequence.rate)
      ? sequence.rate
      : null;
  if (!usable)
    rateFault(props.frameRate, "frameRate", frameRate === null ? "Nothing can be laid on frames." : "The rate of the sequence is used.");
  if (props.cut.length === 0 || props.cut.length !== sequence.entries.length)
    errors.push(
      exportError(
        "binding",
        "cut",
        props.cut.length,
        `${Math.max(1, sequence.entries.length)} rows`,
        props.cut.length === 0
          ? "The cut has no row, so there is nothing to write."
          : "The delivered rows and the sequence describe different cuts. The timeline follows the delivered rows.",
        "Pass the sequence the render drew.",
      ),
    );
  if (frameRate === null || props.cut.length === 0) return null;

  for (const [index, row] of props.cut.entries()) {
    const entry: IAutoMovieSequenceDisplay.IEntry | undefined =
      sequence.entries[index];
    if (entry !== undefined) {
      const before: IAutoMovieCompilerFilm.ICutEntry | undefined = props.cut[index -
        1];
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
                  entry.play.transition.inOffset +
                    entry.play.transition.outOffset <
                    Infinity))
            : false;
      if (!sameSpan || !sameBody)
        errors.push(
          exportError(
            "binding",
            `cut[${index}]`,
            row.type === "play" ? row.play.shotId : row.entryId,
            `entry ${index} of the admitted sequence`,
            "The delivered row does not play this sequence entry. The timeline follows the delivered row.",
            "Pass the admitted sequence and the rows its render reported.",
          ),
        );
    }
    const [first, end]: readonly [number, number] = row.liveFrames;
    const next: number = cut.at(-1)?.liveFrames[1] ?? 0;
    if (first !== next || !Number.isSafeInteger(end) || end < first)
      errors.push(
        exportError(
          "interval",
          `cut[${index}].liveFrames`,
          first,
          `frames from ${next}`,
          "The rows do not cover the film's frames once, in order. This row starts where the one before it ends.",
          "Pass the rows the render reported unchanged.",
        ),
      );
    cut.push(settleTimelineRow(row, cut.at(-1)));
  }
  return { ...props, frameRate, cut, media: settleMedia(frameRate) };

  function settleMedia(
    fallback: IAutoMovieProductionFrameRate,
  ): IAutoMovieExportTimeline["media"] {
    if (media.type === "delivered")
      return { ...media, path: settlePath(media.path, "media.path") };
    const shots: Record<string, IAutoMovieExportTimeline.IShot | null> = {};
    for (const [id, shot] of Object.entries(media.shots)) {
      const at: string = `media.shots[${JSON.stringify(id)}]`;
      if (shot === null) {
        shots[id] = null;
        continue;
      }
      const path: string = settlePath(shot.path, `${at}.path`);
      const timed: boolean = whole(shot.frameRate);
      if (!timed)
        rateFault(shot.frameRate, `${at}.frameRate`, "The rate of the timeline is used.");
      const { playbackRate, ...take }: IAutoMovieExportTimeline.IShot = shot;
      shots[id] = path.length === 0 ? null : {
        ...take,
        path,
        frameRate: timed ? shot.frameRate : fallback,
        start: amount(shot.start, `${at}.start`, 0, -Infinity),
        duration: amount(shot.duration, `${at}.duration`, 0, 0),
        ...(playbackRate === undefined
          ? {}
          : { playbackRate: amount(playbackRate, `${at}.playbackRate`, 1, 0) }),
      };
    }
    return { ...media, shots };
  }

  /** A path that leaves the delivery is written as it stands, with forward slashes. */
  function settlePath(path: string, at: string): string {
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
          path.length === 0
            ? "No file is named, so the clip opens offline."
            : "The timeline keeps finding its media only when both move together. The path is written as it is given.",
          "Name the file relative to the timeline, with forward slashes.",
        ),
      );
    return path.replaceAll("\\", "/");
  }

  /** A finite number above a bound, or what stands for it. */
  function amount(
    value: number,
    path: string,
    fallback: number,
    above: number,
  ): number {
    if (value > above && value < Infinity) return value;
    errors.push(
      exportError(
        "interval",
        path,
        value,
        above === 0 ? "a positive finite number" : "a finite number",
        fallback === 0 && above === 0
          ? "The length of the take is unknown, so the timeline states none."
          : `The number cannot be used. ${fallback} stands for it.`,
        "State the take as its render reported it.",
      ),
    );
    return fallback;
  }

  function whole(
    { numerator, denominator }: IAutoMovieProductionFrameRate,
  ): boolean {
    return Number.isSafeInteger(numerator) &&
      numerator > 0 &&
      Number.isSafeInteger(denominator) &&
      denominator > 0;
  }

  function rateFault(
    rate: IAutoMovieProductionFrameRate,
    path: string,
    instead: string,
  ): void {
    for (const key of ["numerator", "denominator"] as const)
      if (!Number.isSafeInteger(rate[key]) || rate[key] < 1)
        errors.push(
          exportError(
            "interval",
            `${path}.${key}`,
            rate[key],
            "a positive whole number",
            `The exact frame rate is a ratio of two positive whole numbers. ${instead}`,
            "Pass the rate the render reported.",
          ),
        );
  }

  /** Whether two times of the cut can be the same number before rounding. */
  function close(a: number, b: number): boolean {
    return (
      Math.abs(a - b) <=
      roundoff(operations, Math.max(longest, Math.abs(a), Math.abs(b)))
    );
  }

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
        close(a.outOffset, b.outOffset) &&
        JSON.stringify(a.curve) === JSON.stringify(b.curve))
    );
  }
}
