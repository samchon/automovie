import type {
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IExportCatalog } from "../admission/IExportCatalog";
import type { ISettledExport } from "../admission/ISettledExport";
import { exportError } from "../admission/exportError";
import { settleExportClips } from "../admission/settleExportClips";
import { measureReductions } from "../reduction/measureReductions";
import type { IDelayedClock } from "../track/IDelayedClock";
import { measureTracks } from "../track/measureTracks";
import { packTrack } from "../track/packTrack";
import { planDeliveryClock } from "../track/planDeliveryClock";
import { prepareTrack } from "../track/prepareTrack";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfBatch } from "./IGltfBatch";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IGltfJoin } from "./IGltfJoin";
import type { IGltfJoinedShot } from "./IGltfJoinedShot";
import type { IGltfShot } from "./IGltfShot";
import type { IGltfShotSource } from "./IGltfShotSource";
import { createGltfNames } from "./createGltfNames";
import { indexGltfAnimation } from "./indexGltfAnimation";
import { joinGltfShots } from "./joinGltfShots";
import { prepareGltfAsset } from "./prepareGltfAsset";
import { settleGltfShots } from "./settleGltfShots";
import { showGltfShots } from "./showGltfShots";

/**
 * Stop each animation at the last displayed frame and hold it to the cut.
 * A one-frame shot has one evaluated pose and no zero-duration animation.
 * Frame offsets retain exact editorial identity even when FLOAT times round.
 *
 * @param errors Receives what the delivery goes on without, and what stops it last.
 * @param defer Receives the evaluation of the clips, which answers whether the
 *   delivery can go on. It runs after the external pictures have arrived.
 * @returns The files and the budgets that their channels keep, or null when nothing can
 *   be written. A single file of all shots is ready once the clips are evaluated, and is
 *   then written in place of the documents of the shots.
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
  names: "source" | "none",
): (IGltfBatch<IGltfAsset> & Pick<IAutoMovieExportOptions, "budgets"> & {
  readonly film?: () => IGltfAsset | undefined;
}) | null {
  const { request } = settled;
  const known: number = errors.length;
  /** What the film compiler calls each document. */
  const entryIds: string[] = [];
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
  const single: boolean = request.type === "production" &&
    request.files === "single";
  const clocks = single ? new WeakMap<ArrayLike<number>, IDelayedClock>() : undefined;
  const evaluation: IGltfEvaluation = {
    editorial: request.type === "production",
    joined: single,
    names,
    name: single ? createGltfNames(names) : undefined,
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
    entryIds.push(
      evaluation.targets[0]?.name ?? (request.type === "model" ? request.model : request.scene),
    );
    if (!evaluate((): boolean => true)) return null;
    for (const [id, bind] of resources) pending.set(id, [bind]);
    return { documents, budgets: divided() };
  }
  const { frameRate } = settled.clock!;
  const clock = catalog.compiler.film.clock;
  const file: string = "scene." + request.target.format;
  const collect: ((place?: (pointer: string) => string) => void)[] = [];
  const first: number = segments[0]!.segment.start;
  const limit: number = Math.max(
    ...segments.map(({ segment }): number => segment.end),
  );
  const shown = showGltfShots(segments.map(({ segment }) => segment));
  const joined: IGltfJoinedShot[] = [];
  const shotChannelSources: Map<number, readonly string[]>[] = [];
  let nodes: number = 0;
  let film: IGltfAsset | undefined;
  const shots: IGltfShot[] = [];
  let remaining: number = request.limits.outputBytes;
  for (const [index, { segment, begin, last }] of segments.entries()) {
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
    entryIds.push(String(binding.origin));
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
    const channelSources: Map<number, readonly string[]> = new Map();
    shotChannelSources.push(channelSources);
    collect.push((place): void => {
      for (const item of findings) {
        const destination: IAutoMovieExportOutcome.IDestination | null = item.destination;
        const source: readonly string[] = ["shot", String(binding.origin), ...item.source];
        const channelMatch: RegExpExecArray | null =
          destination === null ? null : /^\/animations\/0\/channels\/(\d+)$/u.exec(destination.pointer);
        if (channelMatch !== null)
          channelSources.set(Number(channelMatch[1]), source);
        outcomes.push({
          ...item,
          source,
          destination: destination && (place
            ? { file: destination.file, pointer: place(destination.pointer) }
            : { ...destination, file: prefix + destination.file }),
        });
      }
    });
    documents.push({ prefix, value });
    if (single)
      joined.push({
        asset: value,
        name: `shot ${binding.origin}`,
        lead: elapsed(start),
        shown: shown[index] ? [elapsed(shown[index][0]), elapsed(shown[index][1])] : null,
      });
    shots.push({
      asset: single ? file : prefix + file,
      camera: single && camera !== null
        ? `/nodes/${Number(camera.slice("/nodes/".length)) + nodes}`
        : camera,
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
      ...(single ? { shown: shown[index] } : {}),
    });
    nodes += value.nodes.length;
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
  if (!evaluate((): boolean => {
    const join: IGltfJoin | null = single
      ? joinGltfShots(joined, evaluation.name!, elapsed(limit), request.limits.outputBytes, clocks)
      : null;
    if (single && !join)
      return stop(exportError("capacity", "limits.outputBytes", request.limits.outputBytes,
        "Room for every shot in one file", "The streams of the shots exceed output capacity.", "Reduce the selection."));
    for (const [i, append] of collect.entries()) append(join?.places[i]);
    if (join) tellJoin(join);
    return true;
  }))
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
    ...(single ? { film: (): IGltfAsset | undefined => film } : {}),
  };

  /** Seconds from the beginning of the delivery to a frame of the production. */
  function elapsed(frame: number): number {
    return (clock.seconds(frame, frameRate).value ??
      0) -
      (clock.seconds(first, frameRate).value ??
      0);
  }

  /** Keep the one file, and report what it changes in its shots. */
  function tellJoin(join: IGltfJoin): void {
    film = join.asset;
    if (film.animations.length)
      outcomes.push({
        source: ["film"],
        feature: "timing",
        status: join.drift.seconds > 0 ? "approximated" : "preserved",
        destination: { file, pointer: "/animations/0" },
        evidence: [{
          type: "measured",
          metric: "time-s",
          maximum: join.drift.seconds,
          bound: join.drift.seconds,
          witness: ["second", String(join.drift.at)],
        }],
      });
    for (const [i, { segment }] of segments.entries()) {
      const span = shown[i]!;
      if (span?.[0] === segment.start) continue;
      outcomes.push({
        source: ["shot", String(segment.binding.origin), "transition"],
        feature: "visibility",
        status: span ? "approximated" : "unsupported",
        destination: span && { file, pointer: `/nodes/${join.holder + i}` },
        evidence: [{
          type: "unknown",
          metric: null,
          reason: span
            ? `One file shows one shot at a time. This one takes over at frame ${span[0]}, in the middle of the overlap.`
            : "One file shows one shot at a time. This one ends inside the shot before it and is never shown.",
        }],
      });
    }
    for (const item of join.collapsed) {
      const origin: string = String(segments[item.shot]!.segment.binding.origin);
      const source: readonly string[] =
        item.channel !== null
          ? (shotChannelSources[item.shot]?.get(item.channel) ?? ["shot", origin])
          : ["shot", origin, "visibility"];
      outcomes.push({
        source,
        feature: "timing",
        status: "approximated",
        destination: item.joinedChannel === null
          ? null
          : { file, pointer: `/animations/0/channels/${item.joinedChannel}` },
        evidence: [{
          type: "unknown",
          metric: "time-s",
          reason: `${item.count} key(s) collided at float32 second ${item.mergedTo} (from ${item.at} s) and were merged to the right-side value.`,
        }],
      });
    }
  }

  function divided(): IAutoMovieExportOptions["budgets"] {
    return catalog.compiler.film.shareSurfaceTolerance(request, evaluation.levers);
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
  function evaluate(collect: () => boolean): boolean {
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
    // The admission owns the partial report on failure. Joining unfinished
    // shots could add a second capacity fault after the capture already failed.
    defer((): boolean => capture() && collect());
    return true;
  }

  function capture(): boolean {
    const film = catalog.compiler.film;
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
    const result: ReturnType<typeof film.captureDelivery> = film.captureDelivery({
      type: "generation",
      request: request.type === "production" && request.evaluation.type === "range"
        ? {
            ...request,
            budgets: divided(),
            evaluation: {
              type: "range",
              start: segments[0]!.segment.start,
              end: Math.max(...segments.map(({ segment }): number => segment.end)),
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
    }, { prepareTrack, packTrack: (props) => packTrack(props, evaluation.joined) });
    const stopped = interruption();
    const warnings = result.warnings ?? [];
    if (stopped) {
      errors.push(...warnings);
      return stop(stopped);
    }
    if (!result.success) {
      // Sample exhaustion leads the capture's findings. A reader fault
      // follows the observations that preceded it.
      const cause = result.errors[0];
      if (cause?.kind === "capacity" && cause.path === "limits.samples")
        errors.push(...result.errors, ...warnings);
      else errors.push(...warnings, ...result.errors);
      return false;
    }
    errors.push(...warnings);
    const { takes } = result.value;
    const entryIndex: Map<string, number> = new Map();
    for (let i: number = 0; i < entryIds.length; ++i)
      if (!entryIndex.has(entryIds[i]!)) entryIndex.set(entryIds[i]!, i);
    const documentFor = (
      take: IAutoMovieFilmDeliveryCapture.ITake,
    ): IGltfAsset => {
      const idx: number = take.segment.source
        ? (entryIndex.get(take.segment.entryId) ?? -1)
        : 0;
      return documents[idx]!.value;
    };
    const takesByDocument: Map<
      IGltfAsset,
      IAutoMovieFilmDeliveryCapture.ITake[]
    > = new Map();
    for (let i: number = 0; i < takes.length; ++i) {
      const take: IAutoMovieFilmDeliveryCapture.ITake = takes[i]!;
      const doc: IGltfAsset = documentFor(take);
      let list = takesByDocument.get(doc);
      if (list === undefined) {
        list = [];
        takesByDocument.set(doc, list);
        // Before measuring, give each document the hidden rest of its first
        // clip. Film has already copied the opening from the borrowed sample.
        if (!take.snapshot) {
          for (const { law, channels } of take.tracks) {
            if (law.path !== "scale" || law.interpolation !== "STEP") continue;
            const channel: IAutoMovieFilmDeliveryPlan.IChannel = channels[0]!;
            if (channel.type !== "node" || channel.property !== "scale") continue;
            const opening: readonly number[] = channel.values[0]!;
            if (opening.length === 3 && opening.every((value: number): boolean => value === 0))
              doc.nodes[channel.node]!.scale = opening.slice();
          }
        }
      }
      list.push(take);
    }
    const influencesByEntry: Map<string, IGltfEvaluation["influences"]> =
      new Map();
    for (let i: number = 0; i < evaluation.influences.length; ++i) {
      const entry = evaluation.influences[i]!;
      let list = influencesByEntry.get(entry.study.document);
      if (list === undefined) {
        list = [];
        influencesByEntry.set(entry.study.document, list);
      }
      list.push(entry);
    }
    for (const [index, { value }] of documents.entries())
      measureSkins(
        influencesByEntry.get(entryIds[index]!) ?? [],
        value,
        takesByDocument.get(value) ?? [],
      );
    const measured: ReturnType<typeof measureTracks> = measureTracks(
      takes,
      (take): IGltfAsset["nodes"] => documentFor(take).nodes,
      clocks && ((take, times) => {
        const lead = joined[entryIndex.get(take.segment.entryId)!]!.lead;
        const cached = clocks.get(times);
        if (cached?.lead === lead) return cached;
        const clock = planDeliveryClock(times, lead);
        clocks.set(times, clock);
        return clock;
      }),
    );
    errors.push(...measured.findings);
    const animation = indexGltfAnimation(
      takes.flatMap(({ tracks }) => tracks.flatMap(({ channels }) => channels)),
      measured.outcomes,
    );
    for (const run of evaluation.clips) {
      const error: IAutoMovieExportError | null = run(animation);
      if (error) return stop(error);
    }
    return true;
  }

  /** Add to each reduced skin of a file how far its vertices move. */
  function measureSkins(
    reduced: readonly IGltfEvaluation["influences"][number][],
    { nodes }: IGltfAsset,
    takes: readonly IAutoMovieFilmDeliveryCapture.ITake[],
  ): void {
    if (reduced.length === 0) return;
    const worst: ReturnType<typeof measureReductions> = measureReductions(
      reduced.map(({ study }) => study),
      nodes,
      takes,
    );
    for (const [index, observation] of worst.entries()) {
      if (observation === null) continue;
      // The matrices of a chain can overflow together.
      if (observation.maximum < Infinity)
        reduced[index]!.evidence.push(observation);
      else
        errors.push(
          exportError(
            "binding",
            "influences",
            null,
            "Joints within the range of numbers",
            "The reduced influences move a vertex beyond the range of numbers. The skin is written and its reduction is not measured.",
            "Correct the joints of the skin.",
          ),
        );
    }
  }
}
