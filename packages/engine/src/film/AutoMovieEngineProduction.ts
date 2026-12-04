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
   * Reduce a frame rate in frames per second to its exact integer ratio.
   *
   * Scalars represent whole frame rates. A noninteger scalar or any nonpositive or unsafe term throws.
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
   * Compare two frame rates by their reduced integer ratios.
   *
   * Invalid inputs throw as in {@link canonicalProductionFrameRate}.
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
   * Map a film-frame boundary to an integer clock tick.
   *
   * Round once from the exact ratio. Half ticks round up with `nearest`. Invalid frame or rate inputs and ticks beyond `Number.MAX_SAFE_INTEGER` throw.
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
   * Map a film-frame boundary to binary64 seconds.
   *
   * Equivalent rates yield identical bits. The division rounds the exact ratio while the frame times the reduced denominator is a safe integer. Invalid frame or rate inputs throw.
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
   * Map a half-open film-frame interval to destination ticks.
   *
   * Both boundaries use the same rounding. An inverted, empty, or tick-collapsed interval throws, as do invalid boundary inputs.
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
   * Resolve the exact ratio carried by a production frame rate.
   *
   * With an exact rate, `fps` must equal its quotient as a double. Without one, `fps` must be a positive safe integer.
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
   * Select and copy the layers drawn by one render pass.
   *
   * Beauty uses every weighted layer. A guide pass uses the heaviest layer at weight `1`, choosing the incoming layer on a tie. An empty guide-pass layer list throws `TypeError`.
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
   * Resolve a film-global frame into its weighted shot layers.
   *
   * Use a canonical timeline and a safe integer frame within its range. A dissolve pairs the outgoing tail with the incoming frame. A fade uses the smaller incoming or outgoing weight. Invalid segments, a missing dissolve predecessor, or inconsistent rates throw.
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
   * Merge production lights into one shot-local lighting sample.
   *
   * An unpinned shot or absent lighting returns a shallow copy of the staged list. Otherwise, resolve sources on the pinned story clock. Replace matching IDs in place and append the remaining sources in declaration order. Light objects are shared.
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
