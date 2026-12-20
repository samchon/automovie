import type {
  IAutoMovieCompilerFilm,
  IAutoMovieExportTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieTransition,
} from "@automovie/interface";

import type { IOtioClip } from "./IOtioClip";

/** Share of a frame below which a boundary counts as binary64 roundoff. */
const FRAME_ROUNDOFF: number = 1e-6;

/**
 * Lay the cut's rows on whole frames and report every loss of doing so.
 *
 * Over the delivered film a clip reads the output frames its entry is live in.
 * Over per-shot takes a clip starts at the nearest media frame of its central
 * trim and lasts until the next entry starts, so a blend reads each adjacent
 * take beyond its clip by its handle. OpenTimelineIO's clip ranges exclude
 * transition spans, as its time range tutorial defines.
 */
export function planOtioClips(props: IAutoMovieExportTimeline): {
  clips: IOtioClip[];
  losses: IAutoMovieExportTimeline.ILoss[];
} {
  const { cut, media, frameRate }: IAutoMovieExportTimeline = props;
  const losses: IAutoMovieExportTimeline.ILoss[] = [];
  if (media.type === "delivered") {
    const duration: number = cut.at(-1)!.liveFrames[1];
    const clips: IOtioClip[] = [];
    for (const [index, row] of cut.entries()) {
      const [first, end]: readonly [number, number] = row.liveFrames;
      if (first >= end) continue;
      const label: string = row.type === "play" ? row.play.shotId : row.entryId;
      clips.push({
        kind: "clip",
        entry: index,
        name: `${index}:${label}`,
        first,
        end,
        range: {
          start: first,
          startRate: frameRate,
          duration: end - first,
          durationRate: frameRate,
        },
        scalar: 1,
        path: media.path,
        available: {
          start: 0,
          startRate: frameRate,
          duration,
          durationRate: frameRate,
        },
        transition: null,
      });
    }
    return { clips, losses };
  }

  function snap(
    seconds: number,
    rate: IAutoMovieProductionFrameRate,
    path: string,
  ): number {
    const exact: number = (seconds * rate.numerator) / rate.denominator;
    const frame: number = Math.round(exact);
    if (Math.abs(exact - frame) > FRAME_ROUNDOFF)
      losses.push({
        kind: "frame",
        path,
        reason: `Second ${seconds} is frame ${exact}, written as frame ${frame}.`,
      });
    return frame;
  }
  const firsts: number[] = cut.map(
    (row: IAutoMovieCompilerFilm.ICutEntry, index: number): number =>
      snap(row.start, frameRate, `cut[${index}].start`),
  );
  const lastEnd: number = snap(
    cut.at(-1)!.end,
    frameRate,
    `cut[${cut.length - 1}].end`,
  );
  const clips: IOtioClip[] = cut.map(
    (row: IAutoMovieCompilerFilm.ICutEntry, index: number): IOtioClip => {
      const first: number = firsts[index]!;
      const end: number = firsts[index + 1] ?? lastEnd;
      if (row.type === "gap")
        return {
          kind: "gap",
          entry: index,
          name: `${index}:${row.entryId}`,
          first,
          end,
          range: {
            start: 0,
            startRate: frameRate,
            duration: end - first,
            durationRate: frameRate,
          },
          scalar: 1,
          path: null,
          available: null,
          transition: null,
        };

      const path: string = `cut[${index}]`;
      const take: IAutoMovieExportTimeline.IShot | null =
        media.shots[row.play.shotId] ?? null;
      const previous: IAutoMovieCompilerFilm.ICutEntry | undefined =
        cut[index - 1];
      const incoming: Omit<IAutoMovieTransition, "location"> | null =
        previous?.type === "play" ? previous.play.transition : null;
      if (take === null)
        losses.push({
          kind: "media",
          path,
          reason: `Shot "${row.play.shotId}" has no take, so its clip opens offline.`,
        });
      if (incoming?.kind === "fade")
        losses.push({
          kind: "transition",
          path: `sequence.entries[${index - 1}].play.transition`,
          reason:
            "OpenTimelineIO names no dip through black, so the fade is a custom transition the recipient may draw as a cut.",
        });
      const rate: IAutoMovieProductionFrameRate = take?.frameRate ?? frameRate;
      const baked: number = take?.playbackRate ?? 1;
      const transition: IOtioClip.ITransition | null =
        incoming === null
          ? null
          : {
              kind: incoming.kind,
              inFrames:
                incoming.inOffset === 0
                  ? 0
                  : Math.max(
                      0,
                      first -
                        snap(row.activeStart, frameRate, `${path}.activeStart`),
                    ),
              outFrames:
                incoming.outOffset === 0
                  ? 0
                  : Math.max(
                      0,
                      snap(
                        previous!.activeEnd,
                        frameRate,
                        `cut[${index - 1}].activeEnd`,
                      ) - first,
                    ),
            };
      return {
        kind: "clip",
        entry: index,
        name: `${index}:${row.play.shotId}`,
        first,
        end,
        range: {
          start: snap(
            (row.play.central.start - (take?.start ?? 0)) / baked,
            rate,
            `${path}.play.central.start`,
          ),
          startRate: rate,
          duration: end - first,
          durationRate: frameRate,
        },
        scalar: row.play.playbackRate / baked,
        path: take?.path ?? null,
        available:
          take === null
            ? null
            : {
                start: 0,
                startRate: rate,
                duration: Math.floor(
                  (take.duration * rate.numerator) / rate.denominator +
                    FRAME_ROUNDOFF,
                ),
                durationRate: rate,
              },
        transition,
      };
    },
  );

  // Each clip reads its take across its central span plus both adjacent handles.
  for (const [
    index,
    { kind, range, scalar, available, transition },
  ] of clips.entries()) {
    if (kind !== "clip" || available === null) continue;
    const rateRatio: number =
      (scalar * (range.startRate.numerator * frameRate.denominator)) /
      (range.startRate.denominator * frameRate.numerator);
    const readStart: number =
      range.start - (transition?.inFrames ?? 0) * rateRatio;
    const readEnd: number =
      range.start +
      (range.duration + (clips[index + 1]?.transition?.outFrames ?? 0)) *
        rateRatio;
    if (
      readStart < -FRAME_ROUNDOFF ||
      readEnd > available.duration + FRAME_ROUNDOFF
    )
      losses.push({
        kind: "handle",
        path: `cut[${index}]`,
        reason: `The clip and its adjacent blends read media frames [${readStart}, ${readEnd}) of a take holding ${available.duration}.`,
      });
  }
  return { clips, losses };
}
