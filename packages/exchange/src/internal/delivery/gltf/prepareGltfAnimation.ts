import type {
  IAutoMovieExportClips,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfAnimation } from "./IGltfAnimation";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IGltfReduction } from "./IGltfReduction";
import type { IGltfSampleBudget } from "./IGltfSampleBudget";
import type { IGltfTrack } from "./IGltfTrack";
import { checkGltfContinuity } from "./checkGltfContinuity";
import { encodeGltfTrack } from "./encodeGltfTrack";
import { isGltfNodePath } from "./isGltfNodePath";
import { planGltfCuts } from "./planGltfCuts";
import { prepareGltfReductionProbe } from "./prepareGltfReductionProbe";
import { readGltfSample } from "./readGltfSample";
import { recordGltfObservation } from "./recordGltfObservation";
import { refineGltfTrack } from "./refineGltfTrack";
import { reportGltfDisplacement } from "./reportGltfDisplacement";
import { resolveGltfTracks } from "./resolveGltfTracks";
import { shareGltfRefinement } from "./shareGltfRefinement";

/** Bind a held pose or named local animations to the same prepared hierarchy. */
export function prepareGltfAnimation(
  asset: IGltfAsset,
  request: IAutoMovieExportRequest,
  bindings: ReadonlyMap<string, IAutoMovieExportSource.IClip>,
  outcomes: IAutoMovieExportOutcome[],
  counter: IGltfSampleBudget,
  studies: readonly IGltfReduction[],
  errors: IAutoMovieExportError[],
  pending: IGltfEvaluation,
): void {
  if (request.type === "production" || request.evaluation.type === "rest")
    return;
  const frames: Map<string, number> = new Map();
  const surfaces: Map<string, number> = new Map();
  for (const outcome of outcomes) {
    const pointer: string | undefined = outcome.destination?.pointer;
    if (!pointer?.startsWith("/nodes/")) continue;
    const index: number = Number(pointer.slice(7));
    const target: Map<string, number> = outcome.feature === "geometry"
      ? surfaces
      : frames;
    target.set(JSON.stringify(outcome.source), index);
  }
  const evaluation: typeof request.evaluation = request.evaluation;
  const clips: readonly IAutoMovieExportClips.IClip[] = evaluation.type === "clips"
    ? evaluation.clips
    : [
        {
          id: evaluation.clip,
          start: evaluation.seconds,
          end: evaluation.seconds,
        },
      ];
  const file: string = `scene.${request.target.format}`;
  for (const span of clips) {
    const binding: IAutoMovieExportSource.IClip = bindings.get(span.id)!;
    const grid: Set<number> | null = evaluation.type === "snapshot"
      ? null
      : new Set([span.start, span.end]);
    const tracks: IGltfTrack[] = resolveGltfTracks(asset, binding, frames, surfaces, request.target, !grid, errors,
      (track: IGltfTrack): void => {
        if (!grid || track.channel.interpolation === "sampled")
          pending.bakes.push(["clip", span.name ?? span.id, ...track.channel.source, track.channel.path]);
        if (!grid) return;
        planGltfCuts(track, span, pending.editorial, grid, errors);
        if (track.channel.interpolation !== "sampled") return;
        const tolerance: IAutoMovieExportOptions.IBudget | undefined = request.budgets.find((
          budget: IAutoMovieExportOptions.IBudget,
        ): boolean =>
          budget.feature === "animation" && budget.metric === track.metric);
        if (!tolerance || tolerance.coverage !== "sampled")
          errors.push(exportError("loss", "animation", track.metric, "A sampled local error budget",
            "The opaque evaluator cannot certify a continuous error bound.", "Supply a verified direct curve."));
        else track.tolerance = tolerance.maximum;
      });
    if (errors.length === 0) pending.clips.push((): IAutoMovieExportError | null =>
      run(span, binding, tracks, grid ? Array.from(grid).sort((
        a: number,
        b: number,
      ): number => a - b) : []));
  }

  function run(
    span: IAutoMovieExportClips.IClip,
    binding: IAutoMovieExportSource.IClip,
    tracks: IGltfTrack[],
    cuts: number[],
  ): IAutoMovieExportError | null {
    const probe: ReturnType<typeof prepareGltfReductionProbe> | undefined = studies.length
      ? prepareGltfReductionProbe(asset, studies, tracks)
      : undefined;
    const animation: IGltfAnimation = {
      name: span.name ?? span.id,
      channels: [],
      samplers: [],
    };
    const inputs: Map<string, number> = new Map();
    // Direct tracks retain only their own knots. Adaptive tracks can revisit
    // the same instant across refinement and retiming, so cache their rows
    // together without keeping the entire pose at every unrelated knot.
    const adaptive: IGltfTrack[] = evaluation.type === "snapshot"
      ? []
      : tracks.filter(
          (track: IGltfTrack): boolean => track.channel.interpolation === "sampled",
        );
    const samples: Map<number, number[][]> | undefined = adaptive.length
      ? new Map()
      : undefined;
    let actual: number[][] | undefined;
    const pointer: string = `/animations/${asset.animations.length}`;
    if (evaluation.type === "snapshot") {
      const value: ReturnType<typeof sample> = sample(span.start);
      if (!Array.isArray(value)) return value;
      for (const track of tracks) {
        if (isGltfNodePath(track.channel.path))
          asset.nodes[track.node]![track.channel.path] = value[track.slot]!;
        else track.optics!.apply(value[track.slot]!);
        outcomes.push({
          source: ["clip", span.id, ...track.channel.source, track.channel.path],
          feature: "animation",
          status: "baked",
          destination: {
            file,
            pointer: track.optics?.pointer ?? `/nodes/${track.node}/${track.channel.path}`,
          },
          evidence: [
            {
              type: "measured",
              metric: track.metric,
              maximum: 0,
              bound: 0,
              witness: ["local-second", String(span.start)],
            },
          ],
        });
      }
      return null;
    }
    const discontinuity: IAutoMovieExportError | null = checkGltfContinuity(
      tracks,
      span,
      cuts,
      !!probe,
      sample,
    );
    if (discontinuity) return discontinuity;
    // A foreign mandatory cut has verified one-sided limits. Use it as
    // evidence without forcing its clock onto unrelated sampled curves.
    const foreign: boolean = adaptive.some(
      (track: IGltfTrack): boolean => track.keys.size < cuts.length,
    );
    const verify: (() => IAutoMovieExportError | null)[] = [];
    const rotations: Map<number, number> = new Map();
    const splits: Map<number, Map<number, number>> = new Map();
    let extended: boolean = false;
    function split(left: number, right: number, middle: number): void {
      let ends: Map<number, number> | undefined = splits.get(left);
      if (!ends) {
        ends = new Map();
        splits.set(left, ends);
      }
      if (!ends.has(right)) {
        ends.set(right, middle);
        extended = true;
      }
    }
    for (const [index, track] of adaptive.entries()) {
      const failure: IAutoMovieExportError | null = refineGltfTrack(
        track,
        span.start,
        track.tolerance!,
        (time: number) => read(track, index, time),
        animation.name,
        adaptive.length > 1 ? split : undefined,
        undefined,
        track.keys.size < cuts.length ? cuts : undefined,
      );
      if (failure) return failure;
    }
    // Every borrowed subdivision adds a distinct key. If it exposes a
    // still finer excursion, only that track needs another pass unless
    // a new observation or subdivision became available to its peers.
    let dirty: Set<number> | undefined;
    while (splits.size || foreign) {
      extended = false;
      const changed: Set<number> = new Set();
      const before: number = samples!.size;
      const failure: IAutoMovieExportError | null = shareGltfRefinement(
        adaptive,
        span.start,
        samples!,
        splits,
        foreign ? cuts : [],
        (
          slot: number,
          interval: readonly [number, number, number, boolean],
        ): IAutoMovieExportError | null => {
          changed.add(slot);
          if (interval[3]) split(interval[0], interval[2], interval[1]);
          const track: IGltfTrack = adaptive[slot]!;
          return refineGltfTrack(
            track,
            span.start,
            track.tolerance!,
            (time: number) => read(track, slot, time),
            animation.name,
            split,
            interval,
          );
        },
        dirty,
      );
      if (failure) return failure;
      if (!changed.size) break;
      dirty = !extended && before === samples!.size ? changed : undefined;
    }
    let nextAdaptive: number = 0;
    for (const track of tracks) {
      const index: number = track.channel.interpolation === "sampled"
        ? nextAdaptive++
        : -1;
      const error: IAutoMovieExportError | null = encodeGltfTrack(
        asset.buffer,
        animation,
        inputs,
        track,
        span.start,
        pointer,
        file,
        outcomes,
        (time: number) => read(track, index, time),
        (): boolean => ++counter.calls <= request.limits.samples,
        verify,
        samples,
        index,
        pending.interruption,
      );
      if (error) return error;
      if (track.channel.path === "rotation")
        rotations.set(track.node, outcomes.length - 1);
    }
    // A later channel can add a previously unseen probe for an earlier one.
    // Finish all encoding before finalizing any observed maxima.
    let first: IAutoMovieExportError | null = null;
    for (const check of verify) {
      const error: IAutoMovieExportError | null = check();
      if (error && !first) first = error;
    }
    if (first) return first;
    if (rotations.size)
      reportGltfDisplacement(asset.nodes, tracks, samples, rotations, outcomes);
    asset.animations.push(animation);
    return null;

    function read(
      track: IGltfTrack,
      index: number,
      time: number,
    ): number[] | IAutoMovieExportError {
      const existing: number[] | undefined = samples?.get(time)?.[index];
      if (existing) return existing;
      const frame: ReturnType<typeof sample> = sample(time);
      return Array.isArray(frame) ? frame[track.slot]! : frame;
    }

    function sample(
      time: number,
      side: "at" | "before" | "after" = "at",
    ): number[][] | IAutoMovieExportError {
      const prior: IAutoMovieExportError | null = pending.interruption();
      if (prior) return prior;
      if (++counter.calls > request.limits.samples)
        return exportError("capacity", "limits.samples", counter.calls, "A sufficient evaluation budget",
          "The hard sample limit leaves the requested verification unresolved.", "Provide sufficient samples or narrow the span.");
      const borrowed: readonly ArrayLike<number>[] | IAutoMovieExportError = binding.sample!(
        time,
        side,
      );
      const stopped: IAutoMovieExportError | null = pending.interruption();
      if (stopped) return stopped;
      if ("domain" in borrowed) return borrowed;
      const frame: number[][] = [];
      for (const track of tracks) {
        const value: number[] | null = readGltfSample(
          track,
          borrowed[track.slot],
        );
        if (!value || borrowed.length !== tracks.length)
          return exportError("binding", "sample", time, "Finite vectors in declared channel order",
            "A composed sample is incomplete or unrepresentable.", "Supply the complete local pose.");
        if (side === "at" && time !== span.start && time !== span.end &&
          track.channel.interpolation !== "sampled" && track.channel.times[track.cursor] !== time)
          recordGltfObservation(track, time, value);
        frame.push(value);
      }
      // Continuity still consumes every side. Reuse a spatial observation
      // only for a bit-identical complete pose at the same cut. A STEP
      // limit can differ even when the other channels are continuous.
      if (probe) {
        if (side === "at" || !actual || !identical(actual, frame))
          probe(frame, ["clip", animation.name, "second", String(time), side]);
        if (side === "at") actual = frame;
      }
      if (samples && side === "at")
        samples.set(time, adaptive.length === tracks.length ? frame :
          adaptive.map((track: IGltfTrack): number[] => frame[track.slot]!));
      return frame;
    }

    function identical(a: number[][], b: number[][]): boolean {
      for (let i: number = 0; i < a.length; ++i)
        for (let j: number = 0; j < a[i]!.length; ++j)
          if (!Object.is(a[i]![j], b[i]![j])) return false;
      return true;
    }
  }
}
