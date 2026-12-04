import type {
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

interface IPlaybackClock {
  readonly source: IAutoMovieMotionInterval;
  readonly parent: IAutoMovieMotionInterval;
  readonly pointSide: "before" | "after";
  readonly bind: AutoMovieEngineMotionSampling.IBindPlaybackSide;
}

interface IPlaybackBoundary {
  readonly inward: AutoMovieEngineMotionSampling.IPlaybackSecond;
  readonly both: AutoMovieEngineMotionSampling.IPlaybackSecond;
  readonly held: AutoMovieEngineMotionSampling.IPlaybackSecond;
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

function preparePlaybackClock(
  props: AutoMovieEngineMotionSampling.IPlaybackTime,
):
  | IAutoMovieMotionPreparationSuccess<IPlaybackClock>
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
  const fixed: Omit<IPlaybackClock, "bind"> = {
    source: { start, end },
    parent: { start: open, end: close },
    pointSide,
  };
  if (loop !== "repeat" && loop !== "mirror") {
    if (from !== to && !(first < last))
      return playbackRefusal(
        "scale",
        "placement.scale",
        scale,
        "Separate the projected source endpoints.",
      );
    const bind: AutoMovieEngineMotionSampling.IBindPlaybackSide =
      prepareUnloopedPlayback(from, to, first, last, offset, rate);
    return { success: true, value: { ...fixed, bind } };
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
  const bind: AutoMovieEngineMotionSampling.IBindPlaybackSide =
    preparePeriodicPlayback(
      from,
      to,
      rate,
      span,
      loop === "mirror",
      first,
      last,
      seam,
      legAt,
    );
  return { success: true, value: { ...fixed, bind } };
}

function prepareUnloopedPlayback(
  from: number,
  to: number,
  first: number,
  last: number,
  offset: number,
  rate: number,
): AutoMovieEngineMotionSampling.IBindPlaybackSide {
  if (from === to) {
    const point: AutoMovieEngineMotionSampling.IPlaybackSecond = {
      time: from,
      side: "both",
      rate: 0,
    };
    const read: PlaybackRead =
      (): AutoMovieEngineMotionSampling.IPlaybackSecond => point;
    return (): PlaybackRead => read;
  }
  const opening: IPlaybackBoundary = playbackBoundary({
    time: from,
    side: playbackSourceSide("after", rate),
    rate,
  });
  const closing: IPlaybackBoundary = playbackBoundary({
    time: to,
    side: playbackSourceSide("before", rate),
    rate,
  });
  const sourceOffset: number = offset * rate;
  return (side: AutoMovieMotionSampleSide): PlaybackRead => {
    const sourceSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      rate,
    );
    const atFirst: AutoMovieEngineMotionSampling.IPlaybackSecond =
      side === "after"
        ? opening.inward
        : side === "before"
          ? opening.held
          : opening.both;
    const atLast: AutoMovieEngineMotionSampling.IPlaybackSecond =
      side === "before"
        ? closing.inward
        : side === "after"
          ? closing.held
          : closing.both;
    return (t: number): AutoMovieEngineMotionSampling.IPlaybackSecond => {
      if (t <= first) return t === first ? atFirst : opening.held;
      if (t >= last) return t === last ? atLast : closing.held;
      const displacement: number = t - offset;
      return {
        time:
          Math.abs(displacement) < Infinity
            ? displacement * rate
            : t * rate - sourceOffset,
        side: sourceSide,
        rate,
      };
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
function preparePeriodicPlayback(
  from: number,
  to: number,
  rate: number,
  span: number,
  mirror: boolean,
  first: number,
  last: number,
  seam: (leg: number) => number,
  legAt: (t: number) => number,
): AutoMovieEngineMotionSampling.IBindPlaybackSide {
  const end: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    time: to,
    side: playbackSourceSide("before", rate),
    rate,
  };
  const start: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    time: from,
    side: playbackSourceSide("after", rate),
    rate,
  };
  const openingBoth: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    ...start,
    rate: undefined,
  };
  const closingBoth: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    ...end,
    rate: undefined,
  };
  const reversedStart: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    ...end,
    rate: -rate,
  };
  const reversedEnd: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    ...start,
    rate: -rate,
  };
  const period: number = mirror ? 2 * span : span;
  return (side: AutoMovieMotionSampleSide): PlaybackRead => {
    const forwardSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      rate,
    );
    const reverseSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      -rate,
    );
    const forwardJoin: AutoMovieEngineMotionSampling.IPlaybackSecond =
      side === "both"
        ? openingBoth
        : side === "after"
          ? start
          : mirror
            ? reversedEnd
            : end;
    const reverseJoin: AutoMovieEngineMotionSampling.IPlaybackSecond =
      side === "both" ? closingBoth : side === "after" ? reversedStart : end;
    return (t: number): AutoMovieEngineMotionSampling.IPlaybackSecond => {
      if (t === first) return forwardJoin;
      if (t === last) return mirror ? reverseJoin : forwardJoin;
      if (first < t && t < last) {
        const elapsed: number = t - first;
        const remaining: number = last - t;
        return {
          time:
            elapsed <= remaining
              ? from + elapsed * rate
              : to - remaining * rate,
          side: forwardSide,
          rate,
        };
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
      return { time, side: reversed ? reverseSide : forwardSide, rate: slope };
    };
  };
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
  const prepared: ReturnType<typeof preparePlaybackClock> =
    preparePlaybackClock(props);
  if (!prepared.success) return prepared;
  const clock: IPlaybackClock = prepared.value;
  const { start, end }: IAutoMovieMotionInterval = clock.parent;
  if (start === end || clock.source.start === clock.source.end) {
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
