import type {
  IAutoMovieCompilerFilm,
  IAutoMovieExportTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieSequenceDisplayPlay,
  IAutoMovieTransition,
} from "@automovie/interface";

import { roundoff } from "../../roundoff";
import type { IOtioClip } from "./IOtioClip";
import type { IOtioTrack } from "./IOtioTrack";
import { frameAt } from "./frameAt";
import { planOtioLayers } from "./planOtioLayers";

/**
 * Lay the settled rows of a cut, and the layers above them, on whole frames and report
 * every loss of doing so.
 *
 * Over the delivered film a clip reads the output frames its entry is live in.
 * Over per-shot takes a clip starts at the nearest media frame of its central
 * trim and lasts until the next entry starts, so a blend reads each adjacent
 * take beyond its clip by its handle. OpenTimelineIO's clip ranges exclude
 * transition spans, as its time range tutorial defines.
 *
 * @returns The track of the entries first, then one track for each layer from the
 *   bottom up.
 */
export function planOtioClips(props: IAutoMovieExportTimeline): {
  tracks: [IOtioTrack, ...IOtioTrack[]];
  losses: IAutoMovieExportTimeline.ILoss[];
} {
  const { cut, media, frameRate }: IAutoMovieExportTimeline = props;
  const losses: IAutoMovieExportTimeline.ILoss[] = [];
  // A time of the cut sums the lengths and handles of up to all rows before it.
  const operations: number = 2 * (cut.length + 2);
  const longest: number = cut.at(-1)!.activeEnd;

  if (media.type === "delivered") {
    const duration: number = cut.at(-1)!.liveFrames[1];
    /** The film's own picture under a clip, which holds its blend and its speed already. */
    const filmed = (
      name: string,
      { at, entry, first, end }: Pick<IOtioClip, "at" | "entry" | "first" | "end">,
    ): IOtioClip => ({
      kind: "clip",
      at,
      entry,
      name: `${entry}:${name}`,
      first,
      end,
      range: {
        start: first,
        startRate: frameRate,
        duration: end - first,
        durationRate: frameRate,
      },
      scalar: 1,
      path: media.path.length === 0 ? null : media.path,
      available: {
        start: 0,
        startRate: frameRate,
        duration,
        durationRate: frameRate,
      },
      transition: null,
    });
    const clips: IOtioClip[] = [];
    for (const [entry, row] of cut.entries()) {
      const [first, end]: readonly [number, number] = row.liveFrames;
      if (first >= end) continue;
      clips.push(
        filmed(row.type === "play" ? row.play.shotId : row.entryId, {
          at: `cut[${entry}]`,
          entry,
          first,
          end,
        }),
      );
    }
    /** The first frame of the film that is not before a second. */
    const live = (seconds: number): number => {
      const { frame, exact, onFrame }: ReturnType<typeof frameAt> = frameAt(
        seconds,
        frameRate,
        operations,
        longest,
      );
      return Math.min(duration, onFrame ? frame : Math.ceil(exact));
    };
    return {
      tracks: [
        { layer: null, clips },
        ...planOtioLayers(
          props,
          ({ start, end }) => [live(start), live(end)],
          ({ play }, place) => filmed(play.shotId, place),
          losses,
        ),
      ],
      losses,
    };
  }

  const { shots } = media;
  function snap(
    seconds: number,
    rate: IAutoMovieProductionFrameRate,
    path: string,
    magnitude: number = longest,
  ): number {
    const { frame, exact, onFrame }: ReturnType<typeof frameAt> = frameAt(
      seconds,
      rate,
      operations,
      magnitude,
    );
    if (!onFrame)
      losses.push({
        kind: "frame",
        path,
        reason: `Second ${seconds} is frame ${exact}, written as frame ${frame}.`,
      });
    return frame;
  }
  function takeOf(
    { play }: Pick<IAutoMovieSequenceDisplayPlay, "play">,
  ): IAutoMovieExportTimeline.IShot | null {
    return Object.hasOwn(shots, play.shotId) ? shots[play.shotId]! : null;
  }
  function reportMissing(
    row: IAutoMovieSequenceDisplayPlay,
    path: string,
  ): void {
    if (takeOf(row) === null)
      losses.push({
        kind: "media",
        path,
        reason: `Shot "${row.play.shotId}" has no take, so its clip opens offline.`,
      });
  }
  /** A play over the take of its shot. */
  function filmed(
    row: IAutoMovieSequenceDisplayPlay,
    { at, entry, first, end }: Pick<IOtioClip, "at" | "entry" | "first" | "end">,
    transition: IOtioClip.ITransition | null,
  ): IOtioClip {
    const take: IAutoMovieExportTimeline.IShot | null = takeOf(row);
    const rate: IAutoMovieProductionFrameRate = take?.frameRate ?? frameRate;
    const baked: number = take?.playbackRate ?? 1;
    return {
      kind: "clip",
      at,
      entry,
      name: `${entry}:${row.play.shotId}`,
      first,
      end,
      range: {
        start: snap(
          (row.play.central.start - (take?.start ?? 0)) / baked,
          rate,
          `${at}.play.central.start`,
          // The difference carries the rounding of its larger side.
          Math.max(row.play.central.start, take?.start ?? 0) / baked,
        ),
        startRate: rate,
        duration: end - first,
        durationRate: frameRate,
      },
      scalar: row.play.playbackRate / baked,
      path: take?.path ?? null,
      available:
        take === null || take.duration <= 0
          ? null
          : {
              start: 0,
              startRate: rate,
              duration: wholeFrames(take.duration, rate),
              durationRate: rate,
            },
      transition,
    };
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
      const path: string = `cut[${index}]`;
      if (row.type === "gap")
        return {
          kind: "gap",
          at: path,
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

      const previous: IAutoMovieCompilerFilm.ICutEntry | undefined =
        cut[index - 1];
      const incoming: Omit<IAutoMovieTransition, "location"> | null =
        previous?.type === "play" ? previous.play.transition : null;
      reportMissing(row, path);
      if (incoming?.kind === "fade")
        losses.push({
          kind: "transition",
          path: `sequence.entries[${index - 1}].play.transition`,
          reason:
            "OpenTimelineIO names no dip through black, so the fade is a custom transition the recipient may draw as a cut.",
        });
      if (incoming?.curve)
        losses.push({
          kind: "transition",
          path: `sequence.entries[${index - 1}].play.transition.curve`,
          reason:
            "An OpenTimelineIO transition holds no weights, so the recipient draws its own curve.",
        });
      const outgoing: Omit<IAutoMovieTransition, "location"> | null =
        row.play.transition;
      if (
        incoming &&
        outgoing &&
        incoming.outOffset + outgoing.inOffset >
          row.end - row.start + roundoff(operations, longest)
      )
        losses.push({
          kind: "transition",
          path: `sequence.entries[${index}].play.transition`,
          reason:
            "This blend starts before the one before it ends. A recipient that allows two pictures at a time may shorten or refuse it.",
        });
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
      return filmed(row, { at: path, entry: index, first, end }, transition);
    },
  );
  const tracks: [IOtioTrack, ...IOtioTrack[]] = [
    { layer: null, clips },
    ...planOtioLayers(
      props,
      ({ start, end }, at) => [
        snap(start, frameRate, `${at}.start`),
        snap(end, frameRate, `${at}.end`),
      ],
      (row, place) => {
        reportMissing(row, place.at);
        return filmed(row, place, null);
      },
      losses,
    ),
  ];

  // Each clip reads its take across its central span plus both adjacent handles.
  for (const track of tracks)
    for (const [
      index,
      { kind, at, range, scalar, available, transition },
    ] of track.clips.entries()) {
      if (kind !== "clip" || available === null) continue;
      const rateRatio: number =
        (scalar * (range.startRate.numerator * frameRate.denominator)) /
        (range.startRate.denominator * frameRate.numerator);
      const readStart: number =
        range.start - (transition?.inFrames ?? 0) * rateRatio;
      const readEnd: number =
        range.start +
        (range.duration +
          (track.clips[index + 1]?.transition?.outFrames ?? 0)) *
          rateRatio;
      // Both rates are rounded numbers. With the seven operations above and the sum, ten
      // roundings part a whole frame from the number read here.
      if (
        readStart < -roundoff(10, range.start) ||
        readEnd > available.duration + roundoff(10, readEnd)
      )
        losses.push({
          kind: "handle",
          path: at,
          reason: `The clip and its adjacent blends read media frames [${readStart}, ${readEnd}) of a take holding ${available.duration}.`,
        });
    }
  return { tracks, losses };
}

/** Frames that a take of the given length holds whole. */
function wholeFrames(
  seconds: number,
  rate: IAutoMovieProductionFrameRate,
): number {
  const { frame, exact, onFrame }: ReturnType<typeof frameAt> = frameAt(
    seconds,
    rate,
    1,
  );
  return onFrame ? frame : Math.floor(exact);
}
