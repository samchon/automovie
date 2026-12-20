import type {
  IAutoMovieDeliveredCutEntry,
  IAutoMovieExportTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import type { IOtioClip } from "./IOtioClip";

/** Share of a frame below which a boundary counts as binary64 roundoff. */
const FRAME_ROUNDOFF: number = 1e-6;

/**
 * Lay the cut's rows on whole frames and report every loss of doing so.
 *
 * Over the delivered film a clip reads the output frames its entry is live in.
 * Over per-shot takes a clip starts at the nearest media frame of its trim and
 * lasts until the next entry starts, so a dissolve reads the outgoing take
 * beyond its clip by the overlap. OpenTimelineIO's clip ranges exclude
 * transition spans, as its time range tutorial defines.
 */
export function planOtioClips(props: IAutoMovieExportTimeline): {
  clips: IOtioClip[];
  losses: IAutoMovieExportTimeline.ILoss[];
} {
  const { cut, sequence, media, frameRate }: IAutoMovieExportTimeline = props;
  const losses: IAutoMovieExportTimeline.ILoss[] = [];
  if (media.type === "delivered")
    return {
      losses,
      clips: cut
        .filter(
          ({ liveFrames }: IAutoMovieDeliveredCutEntry): boolean =>
            liveFrames[0] < liveFrames[1],
        )
        .map((row: IAutoMovieDeliveredCutEntry): IOtioClip => {
          const [first, end]: [number, number] = row.liveFrames;
          return {
            entry: row.entry,
            name: `${row.entry}:${row.shot}`,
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
              duration: cut.at(-1)!.liveFrames[1],
              durationRate: frameRate,
            },
            transition: null,
          };
        }),
    };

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
    (row: IAutoMovieDeliveredCutEntry, index: number): number =>
      snap(row.start, frameRate, `cut[${index}].start`),
  );
  function tail(index: number): number {
    const row: IAutoMovieDeliveredCutEntry = cut[index]!;
    return snap(row.start + row.played, frameRate, `cut[${index}].played`);
  }
  const clips: IOtioClip[] = cut.map(
    (row: IAutoMovieDeliveredCutEntry, index: number): IOtioClip => {
      const path: string = `cut[${index}]`;
      const take: IAutoMovieExportTimeline.IShot | null =
        media.shots[row.shot] ?? null;
      const transition: IAutoMovieSequenceDisplay.IEntry["transition"] =
        sequence.shots[index]!.transition;
      if (take === null)
        losses.push({
          kind: "media",
          path,
          reason: `Shot "${row.shot}" has no take, so its clip opens offline.`,
        });
      if (transition?.kind === "fade")
        losses.push({
          kind: "transition",
          path: `sequence.shots[${index}].transition`,
          reason:
            "OpenTimelineIO names no dip through black, so the fade is a custom transition the recipient may draw as a cut.",
        });
      const rate: IAutoMovieProductionFrameRate = take?.frameRate ?? frameRate;
      const baked: number = take?.playbackRate ?? 1;
      const end: number = firsts[index + 1] ?? tail(index);
      return {
        entry: index,
        name: `${index}:${row.shot}`,
        first: firsts[index]!,
        end,
        range: {
          start: snap(
            (row.offset - (take?.start ?? 0)) / baked,
            rate,
            `${path}.offset`,
          ),
          startRate: rate,
          duration: end - firsts[index]!,
          durationRate: frameRate,
        },
        scalar: (row.playbackRate ?? 1) / baked,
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
        transition:
          transition === null
            ? null
            : {
                kind: transition.kind,
                frames: tail(index - 1) - firsts[index]!,
              },
      };
    },
  );

  // A clip reads its take until the following blend ends.
  for (const [index, { range, scalar, available }] of clips.entries()) {
    if (available === null) continue;
    const read: number =
      range.start +
      ((range.duration + (clips[index + 1]?.transition?.frames ?? 0)) *
        scalar *
        (range.startRate.numerator * frameRate.denominator)) /
        (range.startRate.denominator * frameRate.numerator);
    if (range.start < 0 || read > available.duration + FRAME_ROUNDOFF)
      losses.push({
        kind: "handle",
        path: `cut[${index}]`,
        reason: `The clip and its outgoing blend read media frames [${range.start}, ${read}) of a take holding ${available.duration}.`,
      });
  }
  return { clips, losses };
}
