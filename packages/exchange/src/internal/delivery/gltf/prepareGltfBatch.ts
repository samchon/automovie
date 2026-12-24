import type {
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IExportCatalog } from "../admission/IExportCatalog";
import type { ISettledExport } from "../admission/ISettledExport";
import { exportError } from "../admission/exportError";
import { settleExportClips } from "../admission/settleExportClips";
import type { IDeliveryDocument } from "./IDeliveryDocument";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfBatch } from "./IGltfBatch";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IGltfShot } from "./IGltfShot";
import type { IGltfShotSource } from "./IGltfShotSource";
import { indexGltfAnimation } from "./indexGltfAnimation";
import { prepareGltfAsset } from "./prepareGltfAsset";
import { settleGltfShots } from "./settleGltfShots";
import { shareSurfaceTolerance } from "./shareSurfaceTolerance";
import { staticResources } from "./staticResources";

/**
 * Stop each animation at the last displayed frame and hold it to the cut.
 * A one-frame shot has one evaluated pose and no zero-duration animation.
 * Frame offsets retain exact editorial identity even when FLOAT times round.
 *
 * @param errors Receives what the delivery goes on without, and what stops it last.
 * @param defer Receives the evaluation of the clips, which answers whether the
 *   delivery can go on. It runs after the external pictures have arrived.
 * @returns The files and the budgets that their channels keep, or null when nothing can
 *   be written.
 */
export function prepareGltfBatch(
  settled: ISettledExport,
  generation: IAutoMovieExportSource.IGeneration,
  pending: Map<string, ((bytes: Uint8Array<ArrayBuffer> | null) => void)[]>,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  catalog: IExportCatalog,
  interruption: () => IAutoMovieExportError | null,
  defer: (evaluate: () => boolean) => void,
  retain: (
    plan: IAutoMovieFilmDeliveryPlan,
    identities: IDeliveryDocument[],
  ) => void,
  names: "source" | "none",
): (IGltfBatch<IGltfAsset> & Pick<IAutoMovieExportOptions, "budgets">) | null {
  const { request } = settled;
  const known: number = errors.length;
  const identities: IDeliveryDocument[] = [];
  const documents: IGltfBatch<IGltfAsset>["documents"] = [];
  const resources: Map<string, (bytes: Uint8Array<ArrayBuffer> | null) => void> = new Map();
  let segments: readonly IGltfShotSource[] = [];
  if (request.type === "production") {
    if (
      settled.segments.some(({ binding }): boolean => !!binding && binding.clip !== null)
    )
      settleExportClips(generation.clips, errors, catalog.clips);
    segments =
      settleGltfShots(settled.segments, settled.clock!.frameRate, errors, catalog);
    if (segments.length === 0) return nothing();
  }
  // The catalog is released before the evaluators run.
  const evaluators: readonly IAutoMovieExportSource.IClip[] = [
    ...catalog.clips.values(),
  ];
  const shared: boolean = segments.length > 1;
  const evaluation: IGltfEvaluation = {
    editorial: request.type === "production",
    names,
    interruption,
    defaults: [],
    clips: [],
    targets: [],
    levers: { translation: 0, rotation: 0, scale: 0, weights: 0 },
    influences: [],
    geometry: shared ? new Map() : undefined,
    images: shared ? new Map() : undefined,
  };
  if (request.type !== "production") {
    const value: IGltfAsset = prepareGltfAsset(
      request,
      generation,
      resources,
      outcomes,
      errors,
      catalog,
      evaluation,
    );
    documents.push({ prefix: "", value });
    identify(
      value,
      evaluation.targets[0]?.name ?? (request.type === "model" ? request.model : request.scene),
      0,
    );
    if (!evaluate(() => {})) return null;
    for (const [id, bind] of resources) pending.set(id, [bind]);
    return { documents, budgets: divided() };
  }
  const { frameRate } = settled.clock!;
  const collect: (() => void)[] = [];
  const first: number = segments[0]!.segment.start;
  const shots: IGltfShot[] = [];
  let remaining: number = request.limits.outputBytes;
  for (const { segment, begin, last } of segments) {
    const { binding, start, end } = segment;
    const prefix: string = `shot-${binding.origin}/`;
    const local: IAutoMovieExportScene = {
      ...request,
      type: "scene",
      scene: segment.scene,
      camera: binding.camera ?? undefined,
      aspectRatio: binding.aspectRatio,
      crop: binding.crop,
      limits: { ...request.limits, outputBytes: remaining },
      evaluation: binding.clip === null
        ? { type: "rest" }
        : begin === last
          ? { type: "snapshot", clip: binding.clip, seconds: begin }
          : {
              type: "clips",
              clips: [
                { id: binding.clip, name: "take", start: begin, end: last },
              ],
            },
    };
    const findings: IAutoMovieExportOutcome[] = [];
    resources.clear();
    evaluation.origin = String(binding.origin);
    const firstClip: number = evaluation.clips.length;
    const value: IGltfAsset = prepareGltfAsset(
      local,
      generation,
      resources,
      findings,
      errors,
      catalog,
      evaluation,
    );
    identify(value, String(binding.origin), firstClip);
    remaining -= value.buffer.length;
    if (firstClip < evaluation.clips.length) {
      const run: IGltfEvaluation["clips"][number] = evaluation.clips[firstClip]!;
      evaluation.clips[firstClip] = (plan): IAutoMovieExportError | null => {
        const base: number = value.buffer.length;
        value.buffer.limit = base + remaining;
        const error: IAutoMovieExportError | null = run(plan);
        remaining -= value.buffer.length - base;
        return error;
      };
    }
    for (const [id, bind] of resources) {
      const group: ((bytes: Uint8Array<ArrayBuffer> | null) => void)[] | undefined = pending.get(
        id,
      );
      if (group) group.push(bind);
      else pending.set(id, [bind]);
    }
    const camera: string | null = binding.camera === null
      ? null
      : (value.cameraNodes.get(binding.camera) ?? null);
    collect.push((): void => {
      for (const item of findings) {
        const destination: IAutoMovieExportOutcome.IDestination | null = item.destination;
        outcomes.push({
          ...item,
          source: ["shot", String(binding.origin), ...item.source],
          destination: destination && { ...destination, file: prefix + destination.file },
        });
      }
    });
    documents.push({ prefix, value });
    shots.push({
      asset: prefix + "scene." + request.target.format,
      camera,
      origin: binding.origin,
      crop: value.crop,
      start,
      end,
      offset: start - first,
      sourceStartSeconds: binding.sourceStartSeconds ?? 0,
      outputStartSeconds: binding.outputStartSeconds,
      rate: binding.rate ?? 1,
      begin,
      last,
    });
    outcomes.push({
      source: ["shot", String(binding.origin)],
      feature: "timing",
      status: "preserved",
      destination: {
        file: "timeline.json",
        pointer: "/shots/" + (shots.length - 1),
      },
      evidence: [
        {
          type: "measured",
          metric: "time-s",
          maximum: 0,
          bound: 0,
          witness: ["frame", String(start)],
        },
      ],
    });
  }
  evaluation.geometry?.clear();
  evaluation.images?.clear();
  if (!evaluate((): void => { for (const append of collect) append(); }))
    return null;
  const bytes: Uint8Array<ArrayBuffer> = new TextEncoder().encode(
    JSON.stringify({
      version: 1,
      frameRate,
      interval: "half-open",
      terminal: "hold-last-frame",
      shots,
    }),
  );
  return {
    documents,
    budgets: divided(),
    manifest: { name: "timeline.json", mimeType: "application/json", bytes },
  };

  function divided(): IAutoMovieExportOptions["budgets"] {
    return shareSurfaceTolerance(request, evaluation.levers);
  }

  function identify(
    asset: IGltfAsset,
    entryId: string,
    firstClip: number,
  ): void {
    identities.push({
      entryId,
      accessors: asset.buffer.accessors.length,
      views: asset.buffer.views.length,
      clips: evaluation.targets.slice(firstClip),
    });
  }

  function nothing(): null {
    errors.push(
      exportError(
        "binding",
        "request",
        null,
        "A mesh, joint, camera or light to write",
        "Nothing of the selection can be written.",
        "Correct the findings above, or select another subject.",
      ),
    );
    return null;
  }

  function stop(error: IAutoMovieExportError): false {
    errors.push(error);
    return false;
  }

  /** Read the rest values and hand the evaluation on. Answers whether to go on. */
  function evaluate(collect: () => void): boolean {
    if (errors.slice(known).some(({ kind }): boolean => kind === "capacity"))
      return false;
    if (documents.every(({ value }): boolean =>
      value.meshes.length + value.cameras.length + value.lights.length + value.movable.size === 0)) {
      nothing();
      return false;
    }
    for (const read of evaluation.defaults) {
      const error: IAutoMovieExportError | null = interruption();
      if (error) return stop(error);
      read();
      const stopped: IAutoMovieExportError | null = interruption();
      if (stopped) return stop(stopped);
    }
    defer((): boolean => {
      const captured: boolean = capture();
      collect();
      return captured;
    });
    return true;
  }

  function capture(): boolean {
    const film = catalog.compiler().film;
    function check(): void {
      const stopped: IAutoMovieExportError | null = interruption();
      if (stopped) throw new Error(stopped.reason);
    }
    const clips: IAutoMovieExportSource.IClip[] = evaluators.map((
      clip,
    ): IAutoMovieExportSource.IClip => ({
      ...clip,
      channels: clip.channels?.map((channel): IAutoMovieExportSource.IChannel => ({
        ...channel,
        derivative: channel.derivative && ((time, side) => {
          check();
          const row = channel.derivative!(time, side);
          check();
          return row;
        }),
      })),
      sample: clip.sample && ((time, side) => {
        check();
        const value = clip.sample!(time, side);
        check();
        return value;
      }),
    }));
    let remainingBytes: number = request.limits.outputBytes;
    for (const { value } of documents) {
      remainingBytes -= value.buffer.length;
      for (const image of value.images)
        remainingBytes -=
        image.bytes.byteLength;
      if (remainingBytes < 0)
        return stop(exportError("capacity", "limits.outputBytes", request.limits.outputBytes,
          "Room for the static files", "The static streams exceed output capacity.", "Reduce the selection."));
    }
    const result: ReturnType<typeof film.planDelivery> = film.planDelivery({
      type: "generation",
      request: request.type === "production" && request.evaluation.type === "range"
        ? {
            ...request,
            budgets: divided(),
            evaluation: {
              type: "range",
              start: segments[0]!.segment.start,
              end: segments.at(-1)!.segment.end,
            },
          }
        : { ...request, budgets: divided() },
      generation: {
        revision: generation.revision,
        basis: generation.basis,
        metersPerUnit: generation.metersPerUnit,
        captureBytes: generation.captureBytes,
        models: generation.models,
        scenes: generation.scenes,
        props: generation.props,
        morphWeights: generation.morphWeights,
        production: settled.clock && { ...settled.clock, segments: segments.map((
          { segment },
        ) => segment) },
        resources: generation.resources,
        outcomes: generation.outcomes,
        clips,
        release: () => generation.release(),
      },
      influences: evaluation.influences.map(({ study }) => study),
      bindings: evaluation.targets.flatMap(({ tracks }) =>
        tracks.map(({ binding }) => binding),
      ),
      resources: documents.flatMap(({ value }, i) =>
        staticResources(value, identities[i]!),
      ),
    });
    if (result.success) retain(result.value, identities);
    errors.push(...(result.warnings ?? []));
    const stopped = interruption();
    if (stopped) return stop(stopped);
    if (!result.success) {
      for (const issue of result.errors) errors.push(issue);
      // Admission already recorded the provider's outcomes. Append only
      // observations made while measuring this conversion, including the
      // refused track, which has no writable destination.
      if (result.value)
        for (const outcome of result.value.slice(generation.outcomes.length)) {
          const influence = outcome.feature === "influences" && outcome.source[0] === "influences"
            ? evaluation.influences[Number(outcome.source[1])]
            : undefined;
          const observation = outcome.evidence[0];
          if (influence && observation?.type === "measured")
            influence.evidence.push(observation);
          else outcomes.push(outcome);
        }
      return false;
    }
    // The compiler tells skins that it could not measure and then answers with none.
    for (const [index, observation] of result.value.influences.entries())
      evaluation.influences[index]?.evidence.push(observation);
    if (!evaluation.clips.length) return true;
    const animation = indexGltfAnimation(
      result.value.expected.channels,
      result.value.outcomes,
    );
    for (const run of evaluation.clips) {
      const error: IAutoMovieExportError | null = run(animation);
      if (error) return stop(error);
    }
    return true;
  }
}
