import type {
  AutoMovieMotionLoop,
  AutoMovieMotionSampleSide,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTimePlacement,
} from "@automovie/interface";
import type { IAutoMovieEngineRefusal } from "../../../motion/IAutoMovieEngineRefusal";
import type {
  AutoMovieEngineMotionSampling,
} from "../../../motion/AutoMovieEngineMotionSampling";
import type { PlaybackRead } from "./PlaybackRead";

type PlaybackProjection<T> = (
  time: number,
  side: AutoMovieMotionSampleSide,
  rate: number | undefined,
) => T;
type ProjectedRead<T> = (t: number) => T;
type ProjectedBinding<T> = (side: AutoMovieMotionSampleSide) => ProjectedRead<T>;

interface IPlaybackClock<T> {
  readonly pointSource: boolean;
  readonly open: number;
  readonly close: number;
  readonly pointSide: "before" | "after";
  readonly bind: ProjectedBinding<T>;
}

interface IPlaybackBoundary<T = AutoMovieEngineMotionSampling.IPlaybackSecond> {
  readonly inward: T;
  readonly both: T;
  readonly held: T;
}

interface INativePlaybackTime {
  readonly duration: number;
  readonly loop: AutoMovieMotionLoop;
}

function playbackBoundary(
  inward: AutoMovieEngineMotionSampling.IPlaybackSecond,
): IPlaybackBoundary {
  return {
    inward,
    both: { ...inward, rate: undefined },
    held: { ...inward, rate: 0 },
  };
}

function playbackRefusal<Kind extends string>(
  type: Kind,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<Kind> {
  return { success: false, type, axis, value, feasible: null, fix };
}

function playbackSourceSide(
  side: AutoMovieMotionSampleSide,
  rate: number,
): AutoMovieMotionSampleSide {
  if (side === "both" || rate > 0) return side;
  return side === "before" ? "after" : "before";
}

function preparePlaybackClock<T>(
  props: AutoMovieEngineMotionSampling.IPlaybackTime,
  project: PlaybackProjection<T>,
):
  | IAutoMovieMotionPreparationSuccess<IPlaybackClock<T>>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionSampling.PlaybackTimeFailure> {
  const { source, parent, loop, placement, pointSide = "after" } = props;
  const { start, end }: IAutoMovieMotionInterval = source;
  const { start: open, end: close }: IAutoMovieMotionInterval = parent;
  const { offset, scale }: IAutoMovieMotionTimePlacement = placement;
  if (start > end)
    return playbackRefusal(
      "interval",
      "source.end",
      end,
      "Order the source interval.",
    );
  if (open > close)
    return playbackRefusal(
      "interval",
      "parent.end",
      close,
      "Order the parent window.",
    );
  const rate: number = 1 / scale;
  if (!(Math.abs(rate) > 0 && Math.abs(rate) < Infinity))
    return playbackRefusal(
      "scale",
      "placement.scale",
      scale,
      "Use an invertible scale with a representable rate.",
    );
  if (Math.abs(offset) === Infinity)
    return playbackRefusal(
      "scale",
      "placement.offset",
      offset,
      "Use a finite placement offset.",
    );

  const from: number = rate > 0 ? start : end;
  const to: number = rate > 0 ? end : start;
  const first: number = offset + scale * from;
  const last: number = offset + scale * to;
  const pointSource: boolean = start === end;
  if (loop !== "repeat" && loop !== "mirror") {
    if (from !== to && !(first < last))
      return playbackRefusal(
        "scale",
        "placement.scale",
        scale,
        "Separate the projected source endpoints.",
      );
    const bind: ProjectedBinding<T> = prepareUnloopedPlayback(
      from,
      to,
      first,
      last,
      offset,
      rate,
      project,
    );
    return { success: true, value: { pointSource, open, close, pointSide, bind } };
  }
  if (open === close && Math.abs(open) === Infinity)
    return playbackRefusal(
      "interval",
      "parent.start",
      open,
      "Use a finite parent second for a periodic point.",
    );

  const scaleMagnitude: number = Math.abs(scale);
  const sourceSpan: number = end - start;
  const span: number =
    sourceSpan < Infinity
      ? scaleMagnitude * sourceSpan
      : scaleMagnitude * end - scaleMagnitude * start;
  const halfSpan: number = span / 2;
  const halfFirst: number = first / 2;
  const seam: (leg: number) => number = (leg: number): number => {
    if (leg === 0) return first;
    if (leg === 1) return last;
    const distance: number = leg * span;
    return Math.abs(distance) < Infinity
      ? first + distance
      : (halfFirst + leg * halfSpan) * 2;
  };
  if (
    !(
      first < last &&
      span > 0 &&
      span < Infinity &&
      seam(-1) < first &&
      last < seam(2)
    )
  )
    return playbackRefusal(
      "loop",
      "source",
      span,
      "Use a positive source leg with distinct projected seams.",
    );

  const legAt: (t: number) => number = preparePlaybackSlot(first, span, seam);
  for (const boundary of [open, close]) {
    if (Math.abs(boundary) === Infinity) continue;
    const leg: number = legAt(boundary);
    const opening: number = seam(leg);
    if (
      !(
        Number.isSafeInteger(leg - 1) &&
        Number.isSafeInteger(leg + 1) &&
        seam(leg - 1) < opening &&
        opening <= boundary &&
        boundary < seam(leg + 1)
      )
    )
      return playbackRefusal(
        "loop",
        "parent",
        boundary,
        "Use a window whose projected legs are distinguishable.",
      );
  }
  const bind: ProjectedBinding<T> = preparePeriodicPlayback(
    from,
    to,
    rate,
    span,
    loop === "mirror",
    first,
    last,
    seam,
    legAt,
    project,
  );
  return { success: true, value: { pointSource, open, close, pointSide, bind } };
}

function projectedPlaybackBoundary<T>(
  time: number,
  side: AutoMovieMotionSampleSide,
  rate: number,
  project: PlaybackProjection<T>,
): IPlaybackBoundary<T> {
  return {
    inward: project(time, side, rate),
    both: project(time, side, undefined),
    held: project(time, side, 0),
  };
}

function prepareUnloopedPlayback<T>(
  from: number,
  to: number,
  first: number,
  last: number,
  offset: number,
  rate: number,
  project: PlaybackProjection<T>,
): ProjectedBinding<T> {
  if (from === to) {
    const point: T = project(from, "both", 0);
    const read: ProjectedRead<T> = (): T => point;
    return (): ProjectedRead<T> => read;
  }
  const opening: IPlaybackBoundary<T> = projectedPlaybackBoundary(
    from,
    playbackSourceSide("after", rate),
    rate,
    project,
  );
  const closing: IPlaybackBoundary<T> = projectedPlaybackBoundary(
    to,
    playbackSourceSide("before", rate),
    rate,
    project,
  );
  const sourceOffset: number = offset * rate;
  return (side: AutoMovieMotionSampleSide): ProjectedRead<T> => {
    const sourceSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      rate,
    );
    const atFirst: T =
      side === "after"
        ? opening.inward
        : side === "before"
          ? opening.held
          : opening.both;
    const atLast: T =
      side === "before"
        ? closing.inward
        : side === "after"
          ? closing.held
          : closing.both;
    return (t: number): T => {
      if (t <= first) return t === first ? atFirst : opening.held;
      if (t >= last) return t === last ? atLast : closing.held;
      const displacement: number = t - offset;
      const time: number =
        Math.abs(displacement) < Infinity
          ? displacement * rate
          : t * rate - sourceOffset;
      return project(time, sourceSide, rate);
    };
  };
}

/* Locate the slot by its projected instant, even if the quotient rounded. */
function preparePlaybackSlot(
  base: number,
  step: number,
  at: (slot: number) => number,
): (t: number) => number {
  return (t: number): number => {
    const difference: number = t - base;
    const quotient: number =
      Math.abs(difference) < Infinity
        ? difference / step
        : t / step - base / step;
    const slot: number = Math.floor(quotient);
    if (t < at(slot)) return slot - 1;
    return t >= at(slot + 1) ? slot + 1 : slot;
  };
}

/*
 * Godot 7c97c297 Animation::track_get_key_indices_in_range separates the
 * closing and opening ranges at a wrap. Blender 93044e11
 * nlastrip_get_frame_actionclip reads the closing leg at the final whole repeat.
 * Use exact projected seam seconds and the selected approach.
 */
function preparePeriodicPlayback<T>(
  from: number,
  to: number,
  rate: number,
  span: number,
  mirror: boolean,
  first: number,
  last: number,
  seam: (leg: number) => number,
  legAt: (t: number) => number,
  project: PlaybackProjection<T>,
): ProjectedBinding<T> {
  const openingSide: AutoMovieMotionSampleSide = playbackSourceSide("after", rate);
  const closingSide: AutoMovieMotionSampleSide = playbackSourceSide("before", rate);
  const end: T = project(to, closingSide, rate);
  const start: T = project(from, openingSide, rate);
  const openingBoth: T = project(from, openingSide, undefined);
  const closingBoth: T = project(to, closingSide, undefined);
  const reversedStart: T = project(to, closingSide, -rate);
  const reversedEnd: T = project(from, openingSide, -rate);
  const period: number = mirror ? 2 * span : span;
  return (side: AutoMovieMotionSampleSide): ProjectedRead<T> => {
    const forwardSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      rate,
    );
    const reverseSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      -rate,
    );
    const forwardJoin: T =
      side === "both"
        ? openingBoth
        : side === "after"
          ? start
          : mirror
            ? reversedEnd
            : end;
    const reverseJoin: T =
      side === "both" ? closingBoth : side === "after" ? reversedStart : end;
    return (t: number): T => {
      if (t === first) return forwardJoin;
      if (t === last) return mirror ? reverseJoin : forwardJoin;
      if (first < t && t < last) {
        const elapsed: number = t - first;
        const remaining: number = last - t;
        const time: number =
          elapsed <= remaining
            ? from + elapsed * rate
            : to - remaining * rate;
        return project(time, forwardSide, rate);
      }
      const leg: number = legAt(t);
      const opening: number = seam(leg);
      const closing: number = seam(leg + 1);
      let reversed: boolean = mirror && leg % 2 !== 0;
      let elapsed: number = t - opening;
      let remaining: number = closing - t;
      if (!(Number.isSafeInteger(leg) && opening <= t && t < closing)) {
        const displacement: number = t - first;
        const remainder: number =
          Math.abs(displacement) < Infinity
            ? displacement % period
            : ((t % period) - (first % period)) % period;
        const phase: number = remainder < 0 ? remainder + period : remainder;
        reversed = mirror && phase >= span;
        elapsed = reversed ? phase - span : phase;
        remaining = span - elapsed;
      }
      if (elapsed === 0) return reversed ? reverseJoin : forwardJoin;
      const slope: number = reversed ? -rate : rate;
      const time: number =
        elapsed <= remaining
          ? (reversed ? to : from) + elapsed * slope
          : (reversed ? from : to) - remaining * slope;
      return project(time, reversed ? reverseSide : forwardSide, slope);
    };
  };
}

function playbackSecond(
  time: number,
  side: AutoMovieMotionSampleSide,
  rate: number | undefined,
): AutoMovieEngineMotionSampling.IPlaybackSecond {
  return { time, side, rate };
}

function scalarSecond(time: number): number {
  return time;
}

/** Prepare native clip sampling with only the local second as output. */
export function prepareNativePlaybackTime(
  clip: INativePlaybackTime,
): ProjectedRead<number> {
  const end: number = Math.max(0, clip.duration);
  const prepared: ReturnType<typeof preparePlaybackClock<number>> =
    preparePlaybackClock(
      {
        source: { start: 0, end },
        placement: { offset: 0, scale: 1 },
        loop: end > 0 ? clip.loop : "none",
        parent: { start: -Infinity, end: Infinity },
      },
      scalarSecond,
    );
  if (!prepared.success) throw new Error(prepared.fix);
  return prepared.value.bind("after");
}

/**
 * Prepare a playback clock before choosing an approach side.
 *
 * The initial and final instants pin the interior approach of the window.
 * Use finite queries on an unbounded periodic clock. The source reader owns
 * its value and any derivative at the selected time and side.
 */
export function preparePlaybackTime(
  props: AutoMovieEngineMotionSampling.IPlaybackTime,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionSampling.IBindPlaybackSide>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionSampling.PlaybackTimeFailure> {
  const prepared: ReturnType<
    typeof preparePlaybackClock<AutoMovieEngineMotionSampling.IPlaybackSecond>
  > = preparePlaybackClock(props, playbackSecond);
  if (!prepared.success) return prepared;
  const clock: IPlaybackClock<AutoMovieEngineMotionSampling.IPlaybackSecond> =
    prepared.value;
  const start: number = clock.open;
  const end: number = clock.close;
  if (start === end || clock.pointSource) {
    const held: AutoMovieEngineMotionSampling.IPlaybackSecond = {
      ...clock.bind(clock.pointSide)(start),
      rate: 0,
    };
    const read: PlaybackRead = (): AutoMovieEngineMotionSampling.IPlaybackSecond => held;
    return { success: true, value: (): PlaybackRead => read };
  }
  const opening: IPlaybackBoundary | undefined =
    start > -Infinity
      ? playbackBoundary(clock.bind("after")(start))
      : undefined;
  const closing: IPlaybackBoundary | undefined =
    end < Infinity ? playbackBoundary(clock.bind("before")(end)) : undefined;
  if (opening === undefined && closing === undefined)
    return { success: true, value: clock.bind };
  return {
    success: true,
    value: (side: AutoMovieMotionSampleSide): PlaybackRead => {
      const read: PlaybackRead = clock.bind(side);
      const atStart: AutoMovieEngineMotionSampling.IPlaybackSecond | undefined =
        opening?.[
          side === "after" ? "inward" : side === "both" ? "both" : "held"
        ];
      const atEnd: AutoMovieEngineMotionSampling.IPlaybackSecond | undefined =
        closing?.[
          side === "before" ? "inward" : side === "both" ? "both" : "held"
        ];
      return (t: number): AutoMovieEngineMotionSampling.IPlaybackSecond => {
        if (t <= start && opening !== undefined)
          return t === start ? atStart! : opening.held;
        if (t >= end && closing !== undefined)
          return t === end ? atEnd! : closing.held;
        return read(t);
      };
    },
  };
}
