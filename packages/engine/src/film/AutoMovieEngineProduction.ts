import {
  IAutoMovieFilmTimeline,
  IAutoMovieFilmTimelineSegment,
  IAutoMovieLight,
  IAutoMovieProductionFrameRate,
  type AutoMovieGuidePass,
  type IAutoMovieFilmBeautyLayer,
  type IAutoMovieInheritProductionLighting,
  type IAutoMovieProductionFrameBoundaryToGridTick,
  type IAutoMovieProductionFrameBoundaryToSeconds,
  type IAutoMovieProductionFrameIntervalToGridTicks,
  type IAutoMovieProductionRenderFrame,
  type IAutoMovieProductionRenderLayer,
  type IAutoMovieProductionRenderLayersForPass,
  type IAutoMovieResolveProductionFrameRate,
} from "@automovie/interface";

import { AutoMovieEngineStory } from "./AutoMovieEngineStory";
import { frame } from "../internal/production-clock/frame";
import { greatestCommonDivisor } from "../internal/production-clock/greatestCommonDivisor";
import { resolveProductionLighting } from "../internal/production-clock/resolveProductionLighting";
import { roundProductionGridTick } from "../internal/production-clock/roundProductionGridTick";

/** Resolve production frame rates, frame grids, render layers and lighting. */
export namespace AutoMovieEngineProduction {
  /**
   * Reduce one positive production frame rate, in frames per second, to its
   * exact integer identity: a numerator and denominator with no common factor.
   *
   * A scalar is accepted only as a positive safe integer and read as `n/1`. A
   * fractional rate must be stated as a numerator and denominator, because a
   * decimal such as 29.97 does not identify the rate that produced it
   * (30000/1001). Throws when a scalar is not a positive safe integer or a term
   * is not a positive safe integer; the message names the rejected value.
   */
  export function canonicalProductionFrameRate(
    input: number | IAutoMovieProductionFrameRate,
  ): IAutoMovieProductionFrameRate {
    if (typeof input === "number") {
      if (input <= 0)
        throw new Error(
          `A scalar production frame rate must be a positive integer, but was ${input}. Supply an exact numerator and denominator for a fractional rate.`,
        );
      return { numerator: input, denominator: 1 };
    }
    if (input.numerator <= 0 || input.denominator <= 0)
      throw new Error(
        `Production frame rate ${input.numerator}/${input.denominator} must use positive integer terms.`,
      );
    const divisor: number = greatestCommonDivisor(
      input.numerator,
      input.denominator,
    );
    return {
      numerator: input.numerator / divisor,
      denominator: input.denominator / divisor,
    };
  }

  /**
   * Whether two production frame rates are the same rate, compared by their
   * reduced integer identity, so `30`, `30/1` and `60/2` are equal while `30`
   * and `30000/1001` are not.
   *
   * Throws, through {@link canonicalProductionFrameRate}, when either rate is
   * not a positive safe integer or a pair of positive safe-integer terms.
   */
  export function equalProductionFrameRates(
    left: number | IAutoMovieProductionFrameRate,
    right: number | IAutoMovieProductionFrameRate,
  ): boolean {
    const canonicalLeft: IAutoMovieProductionFrameRate =
      canonicalProductionFrameRate(left);
    const canonicalRight: IAutoMovieProductionFrameRate =
      canonicalProductionFrameRate(right);
    return (
      canonicalLeft.numerator === canonicalRight.numerator &&
      canonicalLeft.denominator === canonicalRight.denominator
    );
  }

  /**
   * Map one non-negative film-frame boundary onto a destination integer clock,
   * such as audio samples or WebVTT milliseconds.
   *
   * The boundary of frame `f` at rate `n/d` lies at `f·d/n` seconds, so its
   * tick on a `ticksPerSecond` clock is `f·d·ticksPerSecond / n`, rounded once.
   * `nearest` sends an exact half tick upward, and `floor` and `ceiling` are
   * the caller's explicit choices. A frame that is not a non-negative safe
   * integer, a clock rate that is not a positive safe integer, an invalid frame
   * rate, and a tick beyond `Number.MAX_SAFE_INTEGER` each throw an `Error`.
   *
   * @param props.frame Film-frame boundary index, a non-negative safe integer.
   * @param props.frameRate The film's frame rate as an exact ratio.
   * @param props.ticksPerSecond Destination clock rate, a positive safe
   *   integer.
   * @param props.rounding How a boundary between two ticks is resolved.
   * @returns The boundary's tick on the destination clock.
   */
  export function productionFrameBoundaryToGridTick(
    props: IAutoMovieProductionFrameBoundaryToGridTick.IProps,
  ): number {
    if (props.frame < 0)
      throw new Error(
        `Production frame boundary ${props.frame} must be a nonnegative safe integer.`,
      );
    if (props.ticksPerSecond <= 0)
      throw new Error(
        `Destination clock ${props.ticksPerSecond} must be a positive safe integer.`,
      );
    const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
      props.frameRate,
    );
    const numerator: bigint =
      BigInt(props.frame) *
      BigInt(rate.denominator) *
      BigInt(props.ticksPerSecond);
    const denominator: bigint = BigInt(rate.numerator);
    const tick: bigint =
      props.rounding === "floor"
        ? numerator / denominator
        : props.rounding === "ceiling"
          ? (numerator + denominator - 1n) / denominator
          : roundProductionGridTick(numerator, denominator);
    if (tick > BigInt(Number.MAX_SAFE_INTEGER))
      throw new Error(
        `Production frame boundary ${props.frame} exceeds the safe ${props.ticksPerSecond}-tick destination clock.`,
      );
    return Number(tick);
  }

  /**
   * Map one non-negative film-frame boundary to seconds on the film clock.
   *
   * The boundary of frame `f` at rate `n/d` lies at `f·d/n` seconds. The rate
   * is reduced to lowest terms first, so two spellings of one rate give the
   * same bits, and the result is the correctly rounded double of that ratio
   * while `f·d` stays within `Number.MAX_SAFE_INTEGER`; beyond it the product
   * itself rounds. Callers that compare a time with a frame boundary read it
   * here, so they all compare against the same double. A frame that is not a
   * non-negative safe integer, and an invalid frame rate, throw an `Error`.
   *
   * @param props.frame Film-frame boundary index, a non-negative safe integer.
   * @param props.frameRate The film's frame rate as an exact ratio.
   * @returns The boundary's time in seconds.
   */
  export function productionFrameBoundaryToSeconds(
    props: IAutoMovieProductionFrameBoundaryToSeconds.IProps,
  ): number {
    if (props.frame < 0)
      throw new Error(
        `Production frame boundary ${props.frame} must be a nonnegative safe integer.`,
      );
    const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
      props.frameRate,
    );
    return (props.frame * rate.denominator) / rate.numerator;
  }

  /**
   * Map one positive film-frame interval onto a destination integer clock, and
   * refuse an interval the clock cannot represent.
   *
   * Both boundaries go through {@link productionFrameBoundaryToGridTick} with
   * the same rounding, so adjacent intervals share their boundary tick and tile
   * the destination clock without gaps or overlaps. An interval whose end frame
   * is not after its start frame throws an `Error`, and so does one whose two
   * boundaries land on the same tick, because a caption or sound region with no
   * duration on its own clock is not a delivered interval. Every error of the
   * boundary map passes through.
   *
   * @param props.startFrame First film frame of the interval, inclusive.
   * @param props.endFrame Film frame after the last one, exclusive.
   * @param props.frameRate The film's frame rate as an exact ratio.
   * @param props.ticksPerSecond Destination clock rate, a positive safe
   *   integer.
   * @param props.rounding How a boundary between two ticks is resolved.
   * @returns The interval's start and end ticks, end exclusive.
   */
  export function productionFrameIntervalToGridTicks(
    props: IAutoMovieProductionFrameIntervalToGridTicks.IProps,
  ): IAutoMovieProductionFrameIntervalToGridTicks.IResult {
    if (props.endFrame <= props.startFrame)
      throw new Error(
        `Production interval ${props.startFrame}..${props.endFrame} must have a positive frame duration.`,
      );
    const start: number = productionFrameBoundaryToGridTick({
      frame: props.startFrame,
      frameRate: props.frameRate,
      ticksPerSecond: props.ticksPerSecond,
      rounding: props.rounding,
    });
    const end: number = productionFrameBoundaryToGridTick({
      frame: props.endFrame,
      frameRate: props.frameRate,
      ticksPerSecond: props.ticksPerSecond,
      rounding: props.rounding,
    });
    if (end <= start)
      throw new Error(
        `Production interval ${props.startFrame}..${props.endFrame} collapses to ${start}..${end} on the ${props.ticksPerSecond}-tick destination clock.`,
      );
    return { start, end };
  }

  /**
   * The exact frame rate a record carries beside its `fps` display scalar, in
   * lowest terms.
   *
   * When `frameRate` is present it is the identity, reduced by
   * {@link canonicalProductionFrameRate}, and `fps` must equal its quotient
   * exactly as a double; when it is absent, `fps` must be a positive safe
   * integer and reads as `fps/1`. A fractional rate therefore always travels as
   * an explicit numerator and denominator, because a decimal such as `29.97`
   * does not identify `30000/1001`.
   *
   * @param props Any record carrying `fps` and an optional exact `frameRate`,
   *   such as a film timeline, a frame format or a sound plan.
   * @returns The reduced numerator and denominator.
   * @throws {Error} When the exact rate has non-positive or non-safe-integer
   *   terms, when `fps` alone is not a positive safe integer, or when `fps`
   *   disagrees with the exact rate.
   */
  export function resolveProductionFrameRate(
    props: IAutoMovieResolveProductionFrameRate.IProps,
  ): IAutoMovieProductionFrameRate {
    const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
      props.frameRate ?? props.fps,
    );
    if (
      props.frameRate !== undefined &&
      props.fps !== rate.numerator / rate.denominator
    )
      throw new Error(
        `Production fps ${props.fps} does not equal its exact ${rate.numerator}/${rate.denominator} frame-rate identity.`,
      );
    return rate;
  }

  /**
   * The layers one render pass draws for one film frame.
   *
   * Beauty is alpha-composited, so the `beauty` pass gets every layer with its
   * weight. A structural guide pass carries classifications or geometric
   * fields, where linearly blending pixels invents values no layer holds, so it
   * gets only the heaviest layer, with weight `1`; on an exact tie the later
   * layer wins, which is the incoming shot because
   * `sampleProductionRenderFrame` lists the outgoing layer first. Every result
   * is a deep copy, so a caller mutating it cannot alter the frame another pass
   * reads. A guide pass over an empty layer list throws a `TypeError`; a
   * sampled film frame always has at least one.
   *
   * @param frame The sampled film frame, layers in outgoing-then-incoming
   *   order.
   * @param pass The render pass being drawn.
   * @returns New layers for the pass: all of them for beauty, one otherwise.
   */
  export function productionRenderLayersForPass<Layer extends IAutoMovieFilmBeautyLayer>(
    frame: IAutoMovieProductionRenderLayersForPass.IFrame<Layer>,
    pass: AutoMovieGuidePass,
  ): Array<Omit<Layer, "weight"> & IAutoMovieFilmBeautyLayer> {
    if (pass === "beauty")
      return frame.layers.map((layer: Layer): Layer => structuredClone(layer));
    const selected: Layer = frame.layers.reduce(
      (held: Layer, candidate: Layer): Layer =>
        candidate.weight >= held.weight ? candidate : held,
    );
    return [{ ...structuredClone(selected), weight: 1 }];
  }

  /**
   * Resolve one film-global frame to the shot frames that compose it, with
   * dissolve and fade weights.
   *
   * The active segment is the last one whose `[startFrame, endFrame)` contains
   * the frame; the canonical builder orders segment starts without gaps. Inside
   * an incoming dissolve of `d` frames, at offset `k` into the segment, the
   * outgoing segment's tail frame `sourceOutFrame - d + k` is layered at weight
   * `1 - k / d` under the incoming frame at `k / d`. Otherwise the one layer is
   * weighted by the smaller of an incoming fade's `k / d` and an outgoing
   * fade's `remaining / d`, where `remaining` counts this frame and the ones
   * after it in the segment. The timestamp is independently computed binary64
   * frame time at the reduced rational rate, not an exact rational value.
   *
   * The answer depends only on the timeline and the frame number, so a browser
   * seek, a render chunk and a full render resolve the same layers. Throws when
   * the frame is not a safe integer inside `[0, totalFrames)`, when no segment
   * contains it, when a dissolving segment has no predecessor, or when the
   * timeline's rate fields disagree.
   *
   * @param timeline The canonical film timeline.
   * @param globalFrame Film-global frame index.
   * @returns The frame index, its time in seconds, and its weighted layers.
   */
  export function sampleProductionRenderFrame(
    timeline: IAutoMovieFilmTimeline,
    globalFrame: number,
  ): IAutoMovieProductionRenderFrame {
    if (globalFrame < 0 || globalFrame >= timeline.totalFrames)
      throw new Error(
        `Film-global frame ${globalFrame} is outside 0..${timeline.totalFrames - 1}.`,
      );
    let low: number = 0;
    let high: number = timeline.segments.length;
    while (low < high) {
      const middle: number = Math.floor((low + high) / 2);
      if (timeline.segments[middle]!.startFrame <= globalFrame) low = middle + 1;
      else high = middle;
    }
    const index: number = low - 1;
    if (index < 0 || globalFrame >= timeline.segments[index]!.endFrame)
      throw new Error(
        `Film-global frame ${globalFrame} has no builder-owned video segment.`,
      );
    const current: IAutoMovieFilmTimelineSegment = timeline.segments[index]!;
    const offset: number = globalFrame - current.startFrame;
    const incoming: IAutoMovieProductionRenderLayer = {
      shot: current.shot,
      sourceFrame: current.sourceInFrame + offset,
      weight: 1,
    };
    if (
      current.transitionIn.kind === "dissolve" &&
      offset < current.transitionIn.durationFrames
    ) {
      const previous: IAutoMovieFilmTimelineSegment | undefined =
        timeline.segments[index - 1];
      if (previous === undefined)
        throw new Error(
          `Segment "${current.shot}" dissolves without an outgoing segment.`,
        );
      const alpha: number = offset / current.transitionIn.durationFrames;
      return frame(timeline, globalFrame, [
        {
          shot: previous.shot,
          sourceFrame:
            previous.sourceOutFrame -
            current.transitionIn.durationFrames +
            offset,
          weight: 1 - alpha,
        },
        { ...incoming, weight: alpha },
      ]);
    }
    const fadeIn: number =
      current.transitionIn.kind === "fade" &&
      offset < current.transitionIn.durationFrames
        ? offset / current.transitionIn.durationFrames
        : 1;
    const remaining: number = current.endFrame - globalFrame;
    const fadeOut: number =
      current.transitionOut.kind === "fade" &&
      remaining <= current.transitionOut.durationFrames
        ? remaining / current.transitionOut.durationFrames
        : 1;
    return frame(timeline, globalFrame, [
      { ...incoming, weight: Math.min(fadeIn, fadeOut) },
    ]);
  }

  /**
   * One shot's lights at one shot-local instant, with the production's sources
   * inherited at the story moment the shot's pin places that instant at.
   *
   * With no production lighting, or for a shot carrying no story pin, the
   * staged lights come back unchanged in a new array, element by element. A
   * film that says nothing about production light therefore renders the frames
   * it always did, and an unpinned shot is never assigned a story moment it did
   * not claim.
   *
   * Otherwise the production is resolved at `storyTime(pin, seconds)` and
   * merged by light id:
   *
   * - A staged light whose id a production source shares is replaced in place by
   *   that source, so the scene says which of the production's lights it stands
   *   under and the production owns the values.
   * - A production source no staged light names is appended after the staged
   *   lights, in declaration order, so a film states its source once instead of
   *   every scene re-declaring it.
   *
   * The current production assembly caller evaluates this helper once at shot
   * time zero. The result is an opening snapshot, not a continuously resampled
   * production-light track; the shot's own lightMotions subsequently animate
   * that snapshot. Returned light objects are staged or resolved objects
   * themselves, not copies.
   */
  export function inheritProductionLighting(
    props: IAutoMovieInheritProductionLighting.IProps,
  ): IAutoMovieLight[] {
    const { lighting, pin }: typeof props = props;
    if (lighting === null || pin === null) return [...props.lights];

    const resolved: IAutoMovieLight[] = resolveProductionLighting({
      lighting,
      storySeconds: AutoMovieEngineStory.autoMovieStoryTime(pin, props.seconds),
    });
    const inherited: Map<string, IAutoMovieLight> = new Map(
      resolved.map((light: IAutoMovieLight): [string, IAutoMovieLight] => [
        light.id,
        light,
      ]),
    );
    const staged: string[] = props.lights.map(
      (light: IAutoMovieLight): string => light.id,
    );
    return [
      ...props.lights.map(
        (light: IAutoMovieLight): IAutoMovieLight =>
          inherited.get(light.id) ?? light,
      ),
      ...resolved.filter(
        (light: IAutoMovieLight): boolean => !staged.includes(light.id),
      ),
    ];
  }
}
