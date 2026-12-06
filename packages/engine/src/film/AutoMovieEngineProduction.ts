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
import { canonicalProductionFrameRate as internalCanonicalProductionFrameRate } from "../internal/production-clock/canonicalProductionFrameRate";
import { frame } from "../internal/production-clock/frame";
import { productionFrameBoundaryToGridTick as internalProductionFrameBoundaryToGridTick } from "../internal/production-clock/productionFrameBoundaryToGridTick";
import { productionFrameBoundaryToSeconds as internalProductionFrameBoundaryToSeconds } from "../internal/production-clock/productionFrameBoundaryToSeconds";
import { resolveProductionFrameRate as internalResolveProductionFrameRate } from "../internal/production-clock/resolveProductionFrameRate";
import { resolveProductionLighting } from "../internal/production-clock/resolveProductionLighting";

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
    return internalCanonicalProductionFrameRate(input);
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
    return internalProductionFrameBoundaryToGridTick(props);
  }

  /**
   * Map a film-frame boundary to binary64 seconds.
   *
   * Equivalent rates yield identical bits. The division rounds the exact ratio while the frame times the reduced denominator is a safe integer. Invalid frame or rate inputs throw.
   *
   * @param props.frame Film-frame boundary index, a non-negative safe integer.
   * @param props.frameRate The film's frame rate as an exact ratio.
   * @returns The boundary's time in seconds.
   */
  export function productionFrameBoundaryToSeconds(
    props: IAutoMovieProductionFrameBoundaryToSeconds.IProps,
  ): number {
    return internalProductionFrameBoundaryToSeconds(props);
  }

  /**
   * Map a half-open film-frame interval to destination ticks.
   *
   * Both boundaries use the same rounding. An inverted, empty, or tick-collapsed interval throws, as do invalid boundary inputs.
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
   * Resolve the exact ratio carried by a production frame rate.
   *
   * With an exact rate, `fps` must equal its quotient as a double. Without one, `fps` must be a positive safe integer.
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
    return internalResolveProductionFrameRate(props);
  }

  /**
   * Select and copy the layers drawn by one render pass.
   *
   * Beauty uses every weighted layer. A guide pass uses the heaviest layer at weight `1`, choosing the incoming layer on a tie. An empty guide-pass layer list throws `TypeError`.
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
   * Resolve a film-global frame into its weighted shot layers.
   *
   * Use a canonical timeline and a safe integer frame within its range. A dissolve pairs the outgoing tail with the incoming frame. A fade uses the smaller incoming or outgoing weight. Invalid segments, a missing dissolve predecessor, or inconsistent rates throw.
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
