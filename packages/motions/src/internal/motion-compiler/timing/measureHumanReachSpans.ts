import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { measurePhaseTravel } from "../../phase-clock/measurePhaseTravel";
import { prepareHumanReferenceDistance } from "../../reference-frames/prepareHumanReferenceDistance";
import { humanStrokeTraceLoop } from "../../repeat-placement/humanStrokeTraceLoop";
import { varyHumanTransport } from "../../seeded-variation/varyHumanTransport";
import { humanTracePathLayout } from "../../trace-timing/humanTracePathLayout";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";
import type { IHumanReachSpans } from "./IHumanReachSpans";
import type { IMotionSpan } from "./IMotionSpan";
import { timeHumanStrokes } from "./timeHumanStrokes";
import { timeHumanTrace } from "./timeHumanTrace";

/**
 * Measure the least times between the instants of one limb's stages.
 *
 * The limb takes the free-space time of each distance it moves, the time of
 * each stroke or path at its pace, and the time of its first distance to come
 * back. A hold states no time, so it adds none.
 */
export function measureHumanReachSpans(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  opening: string,
  limb: IAutoMovieMotionHumanReach.Limb,
  { side, stages, start, back }: Pick<
    IAutoMovieMotionHumanReach.IArm<string>,
    "side" | "stages" | "start" | "back"
  >,
): IAutoMovieResult<IHumanReachSpans, IAutoMovieMotionError, null> {
  type IPlace = {
    effector: IAutoMovieMotionHumanEffector;
    target: IAutoMovieMotionFrameTarget;
  };
  const warnings: IAutoMovieMotionError[] = [];
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
  const spans: IMotionSpan[] = [];
  let left: string = opening;
  let last: IPlace | undefined;
  span(start ?? opening, 0);
  for (const [index, stage] of stages.entries()) {
    if (stage.type === "goal") {
      const moved: ReturnType<typeof move> = move(stage.start, stage.goal);
      if (!moved.success) return failed(moved);
      if (stage.end !== undefined) span(stage.end, 0);
      continue;
    }
    const at: string = `${axis}.stages[${index}]`;
    if (stage.type === "course")
      return failed(refuseHumanMotion({
        performer: context.subject,
        kind: "parameter",
        axis: at,
        value: stage.type,
        reason: "a course states its path but no pace, so it has no time of its own",
        fix: "give the phase its seconds",
      }, context.offset));
    const effector: IAutoMovieMotionHumanEffector | undefined =
      stage.effector ?? last?.effector;
    const ends: ReturnType<typeof reached> = reached(stage);
    if (!ends.success) return failed(ends);
    warnings.push(...(ends.warnings ?? []));
    if (ends.value === null || ends.value.effector === undefined)
      span(stage.start, 0);
    else {
      const moved: ReturnType<typeof move> = move(stage.start, {
        effector: ends.value.effector,
        target: ends.value.first,
      });
      if (!moved.success) return failed(moved);
    }
    const timed: IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> =
      stage.type === "stroke"
        ? timeHumanStrokes(context, {
            stroke: stage.stroke,
            count: stage.count,
            ...(effector === undefined ? {} : { effector }),
          })
        : timeHumanTrace(context, at, { path: stage.path, frame: stage.frame });
    if (!timed.success) return failed(timed);
    warnings.push(...(timed.warnings ?? []));
    uses.push(...timed.value.uses);
    span(stage.end, timed.value.seconds);
    if (ends.value !== null && ends.value.effector !== undefined)
      last = { effector: ends.value.effector, target: ends.value.last };
  }
  if (back !== undefined) {
    const home: ReturnType<typeof entered> =
      last === undefined ? { success: true, value: 0 } : entered(last);
    if (!home.success) return failed(home);
    const timed: ReturnType<typeof transport> = transport(home);
    if (!timed.success) return failed(timed);
    span(back, timed.value);
  }
  return {
    success: true,
    value: { spans, uses },
    ...(warnings.length === 0 ? {} : { warnings }),
  };

  /** Order an instant after the one the limb was last at. */
  function span(to: string, seconds: number): void {
    if (to !== left || seconds > 0) spans.push({ from: left, to, seconds });
    left = to;
  }

  /** Bring the limb to a place by an instant. */
  function move(
    to: string,
    { effector, target }: IPlace,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    const place: IPlace = { effector, target };
    const timed: ReturnType<typeof transport> = transport(
      last === undefined
        ? entered(place)
        : prepareHumanReferenceDistance(context, {
            from: last.target,
            to: target,
          })(0),
    );
    if (!timed.success) return timed;
    span(to, timed.value);
    last = place;
    return timed;
  }

  /** The distance from where the entry holds the effector to a place. */
  function entered({
    effector,
    target,
  }: IPlace): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    return measurePhaseTravel(context, {
      type: "effector",
      limb,
      side,
      target,
      effector,
    });
  }

  /** The free-space time of a distance. */
  function transport(
    distance: IAutoMovieResult<number, IAutoMovieMotionError, null>,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    if (!distance.success) return distance;
    warnings.push(...(distance.warnings ?? []));
    const timed: ReturnType<typeof varyHumanTransport> = varyHumanTransport(
      context,
      { distance: distance.value, target: 0 },
    );
    if (!timed.success) return timed;
    warnings.push(...(timed.warnings ?? []));
    uses.push(...timed.value.uses);
    return { success: true, value: timed.value.duration };
  }

  /** Where a stroke or a path takes the effector up and leaves it. */
  function reached(
    stage: Extract<(typeof stages)[number], { type: "stroke" | "trace" }>,
  ): IAutoMovieResult<
    | (Pick<Partial<IPlace>, "effector"> & {
        first: IAutoMovieMotionFrameTarget;
        last: IAutoMovieMotionFrameTarget;
      })
    | null,
    IAutoMovieMotionError,
    null
  > {
    const effector: IAutoMovieMotionHumanEffector | undefined =
      stage.effector ?? last?.effector;
    if (stage.type === "stroke" && stage.stroke.type === "between") {
      const { from } = stage.stroke;
      return {
        success: true,
        value: { effector: from.effector, first: from.target, last: from.target },
      };
    }
    if (stage.type === "stroke" && stage.stroke.type !== "trace")
      return {
        success: true,
        value:
          last === undefined
            ? null
            : { ...(effector === undefined ? {} : { effector }), first: last.target, last: last.target },
      };
    const traced = stage.type === "trace" ? stage : stage.stroke;
    if (!("path" in traced)) return { success: true, value: null };
    const points: ReturnType<typeof humanTracePathLayout> =
      traced.type === "trace" && stage.type === "stroke"
        ? humanStrokeTraceLoop(
            context,
            stage.stroke as Parameters<typeof humanStrokeTraceLoop>[1],
          )
        : humanTracePathLayout(context, traced.path, traced.frame);
    if (!points.success) return points;
    const place = (position: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({
      type: "offset",
      of: traced.frame,
      transform: { position, rotation: AutoMovieCoreQuaternion.identity() },
    });
    return {
      ...points,
      value: {
        ...(effector === undefined ? {} : { effector }),
        first: place(points.value[0]!),
        last: place(points.value.at(-1)!),
      },
    };
  }

  function failed(
    refused: IAutoMovieResult.IFailure<null, IAutoMovieMotionError>,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    const noted: readonly IAutoMovieMotionError[] = [
      ...warnings,
      ...(refused.warnings ?? []),
    ];
    return { ...refused, ...(noted.length === 0 ? {} : { warnings: noted }) };
  }
}
