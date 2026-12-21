import type { IAutoMovieFilmFrameClock, IAutoMovieFilmDeliveryPlan,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";

import type { IExportCatalog } from "../admission/IExportCatalog";
import type { IExportPolicy } from "../admission/IExportPolicy";
import { checkExportGrant } from "../admission/checkExportGrant";
import { compareExportOutcomes } from "../admission/compareExportOutcomes";
import { exportError } from "../admission/exportError";
import { indexExportRecords } from "../admission/indexExportRecords";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfBatch } from "./IGltfBatch";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IDeliveryDocument } from "./IDeliveryDocument";
import { staticResources } from "./staticResources";
import type { IGltfShot } from "./IGltfShot";
import { indexGltfAnimation } from "./indexGltfAnimation";
import { prepareGltfAsset } from "./prepareGltfAsset";

/**
 * Stop each animation at the last displayed frame and hold it to the cut.
 * A one-frame shot has one evaluated pose and no zero-duration animation.
 * Frame offsets retain exact editorial identity even when FLOAT times round.
 */
export function prepareGltfBatch(
  report: IAutoMovieExportReport,
  generation: IAutoMovieExportSource.IGeneration,
  pending: Map<string, ((bytes: Uint8Array<ArrayBuffer>) => void)[]>,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  catalog: IExportCatalog,
  policy: IExportPolicy,
  interruption: () => IAutoMovieExportError | null,
  defer: (evaluate: () => void) => void,
  retain: (plan: IAutoMovieFilmDeliveryPlan, identities: IDeliveryDocument[]) => void,
): IGltfBatch<IGltfAsset> {
  const request: IAutoMovieExportRequest = report.request;
  const identities: IDeliveryDocument[] = [];
  const documents: IGltfBatch<IGltfAsset>["documents"] = [];
  const resources: Map<string, (bytes: Uint8Array<ArrayBuffer>) => void> = new Map();
  const shared: boolean = request.type === "production" &&
    report.capture!.production!.segments.length > 1;
  const evaluation: IGltfEvaluation = {
    editorial: request.type === "production",
    interruption,
    bakes: [],
    defaults: [],
    clips: [],
    targets: [],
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
    identify(value, evaluation.targets[0]?.bindings[0]?.entryId ?? (request.type === "model" ? request.model : request.scene), 0);
    evaluate(() => {});
    for (const [id, bind] of resources) pending.set(id, [bind]);
    return { documents };
  }
  const { frameRate, segments } = report.capture!.production!;
  const clock: IAutoMovieFilmFrameClock = catalog.compiler().film.clock;
  const collect: (() => void)[] = [];
  const { clips, scenes } = catalog;
  if (
    segments.some((segment: IAutoMovieExportSource.ISegment): boolean => typeof segment.binding?.clip === "string")
  )
    indexExportRecords(generation.clips,
      (clip: IAutoMovieExportSource.IClip): string => clip.id, "source.clips", errors, clips);
  const first: number = segments[0]!.start;
  const shots: IGltfShot[] = [];
  let remaining: number = request.limits.outputBytes;
  for (const segment of segments) {
    const { binding, start, end } = segment;
    const scene: IAutoMovieSceneDisplay = scenes.get(segment.scene)!;
    if (!binding || !binding.shot.length || !Number.isSafeInteger(binding.origin)
      || binding.origin < 0 || binding.origin > start || (start !== first &&
        binding.origin !== start)
      || (binding.camera === null) !== (scene.cameras.length === 0)
      || !(binding.aspectRatio > 0 &&
        binding.aspectRatio <= Number.MAX_VALUE)) {
      errors.push(
        exportError(
          "binding",
          "production.segments",
          start,
          "A complete hard-cut occurrence",
          "The opening, clock or camera is ambiguous.",
          "Resolve the original stage before trimming.",
        ),
      );
      continue;
    }
    if (binding.topology !== "constant") {
      errors.push(
        exportError(
          "binding",
          "topology",
          start,
          "Stable vertex correspondence within a shot",
          "A changing surface cannot be represented by one editable rig.",
          "Select a constant-topology interval.",
        ),
      );
      continue;
    }
    const opening: number | undefined = binding.outputStartSeconds;
    const previous: number | null = opening === undefined || binding.origin === 0
      ? null : clock.seconds(binding.origin - 1, frameRate).value;
    const next: number | null = opening === undefined || binding.origin === 0
      ? null : clock.seconds(binding.origin + 1, frameRate).value;
    if (opening !== undefined && !(binding.origin === 0 ? opening === 0 :
      previous !== null && next !== null && previous < opening && opening < next)) {
      errors.push(
        exportError(
          "interval",
          "production.outputStartSeconds",
          start,
          "An opening within adjacent frames",
          "The opening and frame ownership disagree.",
          "Bind the original untrimmed opening.",
        ),
      );
      continue;
    }
    function localSecond(frame: number): number | null {
      if (opening === undefined) return clock.seconds(frame, frameRate, binding!.origin).value;
      if (frame === binding!.origin) return 0;
      const display: number | null = clock.seconds(frame, frameRate).value;
      return display === null || display <= opening ? null : display - opening;
    }
    const begin: number | null = localSecond(start);
    const last: number | null = end - 1 === start ? begin : localSecond(end - 1);
    const rate: number = binding.rate ?? 1;
    const sourceStartSeconds: number = binding.sourceStartSeconds ?? 0;
    const clip: IAutoMovieExportSource.IClip | undefined = binding.clip === null
      ? undefined
      : clips.get(binding.clip);
    if (begin === null || last === null || !(rate > 0 && rate <= Number.MAX_VALUE && sourceStartSeconds >= 0
      && sourceStartSeconds + last * rate <= Number.MAX_VALUE)
      || (end - start > 1 && last <= begin)
      || (binding.clip !== null &&
        !(clip &&
        last <= clip.duration &&
        clip.duration <= Number.MAX_VALUE))) {
      errors.push(
        exportError(
          "interval",
          "production.segments",
          start,
          "A covered finite shot clock",
          "The binding cannot resolve the displayed frames.",
          "Bind a composed clip covering the complete interval.",
        ),
      );
      continue;
    }
    const prefix: string = `shot-${binding.origin}/`;
    const local: IAutoMovieExportScene = {
      ...request,
      type: "scene",
      scene: segment.scene,
      camera: binding.camera ?? undefined,
      aspectRatio: binding.aspectRatio,
      crop: binding.crop,
      limits: { ...request.limits, outputBytes: remaining },
      evaluation: !clip
        ? { type: "rest" }
        : begin === last
          ? { type: "snapshot", clip: clip.id, seconds: begin }
          : {
              type: "clips",
              clips: [{ id: clip.id, name: "take", start: begin, end: last }],
            },
    };
    const findings: IAutoMovieExportOutcome[] = [];
    resources.clear();
    evaluation.origin = String(binding.origin);
    const firstClip: number = evaluation.clips.length;
    const firstBake: number = evaluation.bakes.length;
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
    for (let i: number = firstBake; i < evaluation.bakes.length; ++i)
      evaluation.bakes[i]!.unshift("shot", String(binding.origin));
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
      const group: ((bytes: Uint8Array<ArrayBuffer>) => void)[] | undefined = pending.get(
        id,
      );
      if (group) group.push(bind);
      else pending.set(id, [bind]);
    }
    const camera: string | null = findings.find((
      item: IAutoMovieExportOutcome,
    ): boolean =>
      item.feature === "camera" && item.source[3] === binding.camera)?.destination?.pointer ?? null;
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
      sourceStartSeconds,
      outputStartSeconds: opening,
      rate,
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
  evaluate((): void => { for (const append of collect) append(); });
  if (errors.length) return { documents };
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
    manifest: { name: "timeline.json", mimeType: "application/json", bytes },
  };

  function identify(asset: IGltfAsset, entryId: string, firstClip: number): void {
    identities.push({
      entryId, accessors: asset.buffer.accessors.length, views: asset.buffer.views.length,
      clips: evaluation.targets.slice(firstClip),
    });
  }

  function evaluate(collect: () => void): void {
    // Report unpermitted bakes with the other static findings, in the
    // order the delivered outcomes would have had, before any provider read.
    const bakes: IAutoMovieExportOutcome[] = evaluation.bakes.map((
      source: string[],
    ): IAutoMovieExportOutcome => ({
      source, feature: "animation", status: "baked", destination: null, evidence: [],
    })).sort(compareExportOutcomes);
    for (const { source, feature, status } of bakes)
      checkExportGrant(policy, source, feature, status, errors);
    if (errors.length) return;
    for (const read of evaluation.defaults) {
      const error: IAutoMovieExportError | null = interruption();
      if (error) {
        errors.push(error);
        return;
      }
      read();
      const stopped: IAutoMovieExportError | null = interruption();
      if (stopped) {
        errors.push(stopped);
        return;
      }
    }
    if (errors.length) return;
    defer((): void => {
      capture();
      collect();
    });
  }

  function capture(): void {
    const film = catalog.compiler().film;
    function check(): void {
      const stopped: IAutoMovieExportError | null = interruption();
      if (stopped) throw new Error(stopped.reason);
    }
    const clips: IAutoMovieExportSource.IClip[] = generation.clips.map((clip): IAutoMovieExportSource.IClip => ({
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
      for (const image of value.images) remainingBytes -= image.bytes.byteLength;
      if (remainingBytes < 0) {
        errors.push(exportError("capacity", "limits.outputBytes", request.limits.outputBytes,
          "Room for the static files", "The static streams exceed output capacity.", "Reduce the selection."));
        return;
      }
    }
    const result: ReturnType<typeof film.planDelivery> = film.planDelivery({
      type: "generation", request,
      generation: {
        revision: generation.revision, basis: generation.basis, metersPerUnit: generation.metersPerUnit,
        captureBytes: generation.captureBytes, models: generation.models, scenes: generation.scenes,
        props: generation.props, morphWeights: generation.morphWeights,
        production: generation.production, resources: generation.resources, outcomes: generation.outcomes,
        clips, release: () => generation.release(),
      },
      influences: evaluation.influences.map(({ study }) => study),
      bindings: evaluation.targets.flatMap((target) => target.bindings),
      resources: documents.flatMap(({ value }, i) => staticResources(value, identities[i]!)),
    });
    if (result.success) retain(result.value, identities);
    const stopped = interruption();
    if (stopped) {
      errors.push(stopped);
      return;
    }
    if (!result.success) {
      for (const issue of result.errors) errors.push(issue);
      // Admission already recorded the provider's outcomes. Append only
      // observations made while measuring this conversion, including the
      // refused track, which has no writable destination.
      if (result.value)
        for (const outcome of result.value.slice(generation.outcomes.length)) {
          const influence = outcome.feature === "influences" && outcome.source[0] === "influences"
            ? evaluation.influences[Number(outcome.source[1])] : undefined;
          const observation = outcome.evidence[0];
          if (influence && observation?.type === "measured") influence.evidence.push(observation);
          else outcomes.push(outcome);
        }
      return;
    }
    if (result.value.influences.length !== evaluation.influences.length) {
      errors.push(exportError("binding", "influences", result.value.influences.length,
        "One observation for every packed palette",
        "The delivery plan did not preserve skin occurrence order.",
        "Bind each mesh to its own palette and retained document."));
      return;
    }
    for (const [index, observation] of result.value.influences.entries())
      evaluation.influences[index]!.evidence.push(observation);
    if (!evaluation.clips.length) return;
    const animation = indexGltfAnimation(result.value.expected.channels, result.value.outcomes);
    for (const run of evaluation.clips) {
      const error: IAutoMovieExportError | null = run(animation);
      if (error) {
        errors.push(error);
        return;
      }
    }
  }
}
