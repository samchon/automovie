import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  AutoMovieExportFeature,
  IAutoMovieExportAdmission,
  IAutoMovieExportDelivery,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportOutcome,
  IAutoMovieExportPrepared,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportResource,
  IAutoMovieExportSignal,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IExportCatalog } from "../admission/IExportCatalog";
import type { ISettledExport } from "../admission/ISettledExport";
import { compareExportOutcomes } from "../admission/compareExportOutcomes";
import { exportError } from "../admission/exportError";
import type { IDeliveryDocument } from "./IDeliveryDocument";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfBatch } from "./IGltfBatch";
import type { IGltfLayout } from "./IGltfLayout";
import { deliveryContent } from "./deliveryContent";
import { decodeExternalAppearance } from "./decodeExternalAppearance";
import { planGltfLayout } from "./planGltfLayout";
import { prepareGltfBatch } from "./prepareGltfBatch";
import { writeGltf } from "./writeGltf";

/**
 * Transfer a single lease from admission to preview to a completed write.
 *
 * Preparing and writing tell what they go on without in their warnings. They fail
 * where no file can come of them: a limit of the request, a cancellation, another
 * revision, nothing to write or a file that cannot be read back.
 *
 * @param told Findings of the admission, which are not told again.
 */
export function createExportAdmission(
  report: IAutoMovieExportReport,
  settled: ISettledExport,
  generation: IAutoMovieExportSource.IGeneration | null,
  release: () => void,
  catalog: IExportCatalog,
  names: "source" | "none",
  told: readonly IAutoMovieExportError[],
): IAutoMovieExportAdmission {
  const known: Set<string> = new Set(
    told.map((error): string => JSON.stringify(error)),
  );
  let delivery: IAutoMovieFilmDeliveryPlan | undefined;
  let identities: IDeliveryDocument[] = [];
  let started: boolean = false;
  let transferred: boolean = false;
  let layout: IGltfBatch<IGltfLayout> | null = null;
  /** One file of all shots, whose documents are then read back but not delivered. */
  let film: IGltfLayout | undefined;
  let audit: IAutoMovieExportReport = report;
  return {
    report: structuredClone(report),
    prepare,
    dispose(): void {
      if (!transferred) dispose();
    },
  };

  async function prepare(
    resolve?: (resource: IAutoMovieExportResource) => Promise<Uint8Array | null>,
    signal?: IAutoMovieExportSignal,
  ): ReturnType<IAutoMovieExportAdmission["prepare"]> {
    if (started || generation === null) return failure([expired()]);
    started = true;
    const errors: IAutoMovieExportError[] = [];
    let stopped: IAutoMovieExportError | null = null;
    function interruption(): IAutoMovieExportError | null {
      if (stopped) return stopped;
      if (signal?.aborted)
        stopped = exportError("cancelled", "signal", null, "An active preparation",
          "Export preparation was cancelled.", "Admit the export again to retry.");
      else if (!active()) stopped = expired();
      return stopped;
    }

    function interrupted(): boolean {
      const error: IAutoMovieExportError | null = interruption();
      if (!error) return false;
      if (errors.at(-1) !== error) errors.push(error);
      return true;
    }
    try {
      const pending: Map<string, ((
        bytes: Uint8Array<ArrayBuffer> | null,
      ) => void)[]> = new Map();
      const resolvedBytes: Map<string, Uint8Array<ArrayBuffer> | null> =
        new Map();
      const resourceById: Map<string, IAutoMovieExportResource> = new Map(
        report.resources.map((resource): [string, IAutoMovieExportResource] => [
          resource.id,
          resource,
        ]),
      );
      async function readResource(
        resource: IAutoMovieExportResource,
      ): Promise<Uint8Array<ArrayBuffer> | null> {
        if (resolvedBytes.has(resource.id))
          return resolvedBytes.get(resource.id)!;
        let bytes: Uint8Array | null;
        try {
          bytes =
            resolve === undefined
              ? null
              : await resolve(structuredClone(resource));
        } catch {
          bytes = null;
        }
        if (interrupted()) return null;
        const copy: Uint8Array<ArrayBuffer> | null =
          bytes !== null && bytes.length === resource.bytes
            ? new Uint8Array(bytes)
            : null;
        const owned: Uint8Array<ArrayBuffer> | null =
          copy !== null &&
          AutoMovieGeometryPicture.digestAutoMovieBytes(copy) ===
            resource.digest
            ? copy
            : null;
        if (owned === null)
          errors.push(
            exportError(
              "resource",
              "resources",
              resource.id,
              "The captured bytes",
              "The resource is unavailable or its length or digest changed. The delivery goes without it.",
              "Resolve the admitted resource revision.",
            ),
          );
        resolvedBytes.set(resource.id, owned);
        return owned;
      }
      // Decode external glTF/GLB appearances from their bytes before planning.
      for (const [model, appearance] of catalog.appearances) {
        if (typeof appearance.externalAsset !== "string") continue;
        if (interrupted()) return failure(errors);
        const primary: IAutoMovieExportResource | undefined = resourceById.get(
          appearance.externalAsset,
        );
        if (!primary) continue;
        const bytes: Uint8Array<ArrayBuffer> | null =
          await readResource(primary);
        if (interrupted()) return failure(errors);
        if (bytes === null) continue;
        // Pre-resolve only declared imported assets and relative URIs referenced by the glTF buffers/images.
        const companionIds: Set<string> = new Set();
        for (const member of model.imported?.assets ?? [])
          if (member.path !== appearance.externalAsset)
            companionIds.add(member.path);
        const baseDir: string = appearance.externalAsset.includes("/")
          ? appearance.externalAsset.slice(
              0,
              appearance.externalAsset.lastIndexOf("/") + 1,
            )
          : "";
        for (const uri of referencedGltfUris(bytes)) {
          const direct: string = uri;
          const nested: string = baseDir + uri;
          if (
            baseDir.length > 0 &&
            resourceById.has(nested) &&
            nested !== appearance.externalAsset
          )
            companionIds.add(nested);
          else if (
            resourceById.has(direct) &&
            direct !== appearance.externalAsset
          )
            companionIds.add(direct);
        }
        for (const cid of companionIds) {
          const companion: IAutoMovieExportResource | undefined =
            resourceById.get(cid);
          if (!companion) continue;
          await readResource(companion);
          if (interrupted()) return failure(errors);
        }
        const decoded = decodeExternalAppearance(
          model,
          appearance.externalAsset,
          bytes,
          (uri: string): Uint8Array<ArrayBuffer> | null =>
            (baseDir ? resolvedBytes.get(baseDir + uri) : undefined) ??
            resolvedBytes.get(uri) ??
            null,
          errors,
          JSON.stringify(["model", model.id]),
        );
        if (decoded !== null) catalog.appearances.set(model, decoded);
      }
      if (interrupted()) return failure(errors);
      const outcomes: IAutoMovieExportOutcome[] = [];
      let capture: (() => boolean) | undefined;
      const batch: ReturnType<typeof prepareGltfBatch> = prepareGltfBatch(
        settled,
        generation,
        pending,
        outcomes,
        errors,
        catalog,
        interruption,
        (evaluate): void => {
          capture = evaluate;
        },
        (plan, documents): void => {
          delivery = plan;
          identities = documents;
        },
        names,
      );
      clearCatalog();
      if (interrupted() || batch === null) return failure(errors);
      const request: IAutoMovieExportRequest = { ...report.request, budgets: batch.budgets };
      for (const resource of report.resources) {
        const bindings: ((bytes: Uint8Array<ArrayBuffer> | null) => void)[] | undefined = pending.get(
          resource.id,
        );
        if (bindings === undefined) continue;
        if (interrupted()) return failure(errors);
        const owned: Uint8Array<ArrayBuffer> | null =
          await readResource(resource);
        if (interrupted()) return failure(errors);
        for (const bind of bindings) bind(owned);
        pending.delete(resource.id);
      }
      for (const [id, bindings] of pending) {
        errors.push(exportError("resource", "resources", id, "An admitted image reference",
          "The prepared asset contains an undeclared image. The delivery goes without it.",
          "Capture the full image closure."));
        for (const bind of bindings) bind(null);
      }
      if (capture?.() === false) return failure(errors);
      if (interrupted()) return failure(errors);
      outcomes.sort(compareExportOutcomes);
      judge(request, outcomes, errors);
      if (report.outcomes.length !== 0) {
        // Both sequences are already sorted. Merge backwards so a tie keeps
        // the writer's decision first and no unread writer entry is clobbered.
        let local: number = outcomes.length - 1;
        let upstream: number = report.outcomes.length - 1;
        outcomes.length += report.outcomes.length;
        while (upstream >= 0) {
          const item: IAutoMovieExportOutcome = report.outcomes[upstream]!;
          outcomes[local +
            upstream +
            1] = local >= 0 && compareExportOutcomes(outcomes[local]!, item) > 0
            ? outcomes[local--]! : report.outcomes[upstream--]!;
        }
      }
      audit =
        { ...report, request, activeCamera: report.request.type === "production" ? undefined : batch.documents[0]?.value.activeCamera, outcomes };
      let total: number = batch.manifest?.bytes.length ?? 0;
      const documents: IGltfBatch<IGltfLayout>["documents"] = [];
      for (const { prefix, value } of batch.documents) {
        if (interrupted()) return failure(errors);
        const plan: IGltfLayout | IAutoMovieExportError = planGltfLayout(
          value,
          report.request.target.format,
          report.request.limits.outputBytes - total,
        );
        if ("domain" in plan) {
          errors.push(plan);
          return failure(errors);
        }
        documents.push({ prefix, value: plan });
        total += plan.total;
      }
      const joined: IGltfAsset | undefined = batch.film?.();
      if (joined) {
        const own: number = batch.manifest?.bytes.length ?? 0;
        const plan: IGltfLayout | IAutoMovieExportError = planGltfLayout(
          joined,
          report.request.target.format,
          report.request.limits.outputBytes - own,
        );
        if ("domain" in plan) {
          errors.push(plan);
          return failure(errors);
        }
        film = plan;
        total = own + plan.total;
      }
      if (interrupted()) return failure(errors);
      layout = { documents, manifest: batch.manifest };
      const value: IAutoMovieExportPrepared = {
        report: structuredClone(audit),
        bytes: total,
        write,
        dispose,
      };
      transferred = true;
      return success(value, errors);
    } catch (cause) {
      return rethrowAfterRelease(cause);
    } finally {
      if (!transferred && generation !== null) releaseSafely(errors);
    }
  }

  function write(): IAutoMovieResult<IAutoMovieExportDelivery, IAutoMovieExportError, IAutoMovieExportReport> {
    const errors: IAutoMovieExportError[] = [];
    try {
      if (layout === null || !delivery || !active()) {
        errors.push(expired());
        return failure(errors);
      }
      const plan: IGltfBatch<IGltfLayout> = layout;
      layout = null;
      const files: IAutoMovieExportFile[] = [];
      const channels: IAutoMovieFilmDeliveryPlan.IChannel[] = [];
      const resources: IAutoMovieFilmDeliveryPlan.IResource[] = [];
      let index: number = 0;
      const transferredImages: Set<Uint8Array> = new Set();
      // Consume in delivery order and release each plan's intermediate
      // streams as its file takes ownership of the packed bytes.
      plan.documents.reverse();
      while (plan.documents.length) {
        const { prefix, value } = plan.documents.pop()!;
        const emitted: ReturnType<typeof writeGltf> = writeGltf(value);
        if (!Array.isArray(emitted) || !active()) {
          errors.push(Array.isArray(emitted) ? expired() : emitted);
          return failure(errors);
        }
        try {
          const decoded = deliveryContent(emitted, identities[index++]!);
          for (const channel of decoded.channels) channels.push(channel);
          for (const resource of decoded.resources) resources.push(resource);
        } catch (cause) {
          errors.push(
            exportError(
              "binding",
              prefix + emitted[0]!.name,
              null,
              "A readable glTF document and its complete resident buffers",
              cause instanceof Error
                ? cause.message
                : "The delivery could not be decoded.",
              "Rebuild the destination from the same generation.",
            ),
          );
          return failure(errors);
        }
        if (film) continue;
        for (const file of emitted) {
          if (!prefix) files.push(file);
          else {
            const duplicate: boolean = file.mimeType.startsWith("image/") &&
              transferredImages.has(file.bytes);
            if (file.mimeType.startsWith("image/"))
              transferredImages.add(file.bytes);
            files.push({
              ...file,
              name: prefix + file.name,
              bytes: duplicate ? file.bytes.slice() : file.bytes,
            });
          }
        }
      }
      if (film) {
        const emitted: ReturnType<typeof writeGltf> = writeGltf(film);
        if (!Array.isArray(emitted)) {
          errors.push(emitted);
          return failure(errors);
        }
        files.push(...emitted);
      }
      const receipt = catalog.compiler().film.assessDelivery(delivery, { channels, resources });
      // The files are whole. What the comparison misses is told with them.
      errors.push(...(receipt.warnings ?? []));
      if (!receipt.success) {
        errors.push(...receipt.errors);
        if (receipt.value) {
          const observed = receipt.value.slice(generation!.outcomes.length);
          const retained = audit.outcomes.filter(
            (item): boolean =>
              !observed.some(
                (entry): boolean =>
                  entry.feature === item.feature &&
                  entry.source.length === item.source.length &&
                  entry.source.every(
                    (part: string, idx: number): boolean =>
                      part === item.source[idx],
                  ),
              ),
          );
          audit =
            { ...audit, outcomes: [...retained, ...observed].sort(compareExportOutcomes) };
        }
      } else if (receipt.value.type !== "accepted") {
        receipt.value.release();
        errors.push(exportError("loss", "delivery", null, "Accepted decoded tracks",
          "The encoded files miss a budget that a finer delivery plan would keep.",
          "Prepare a new delivery with the required refinement."));
      }
      if (plan.manifest) files.push(plan.manifest);
      const cleanup: IAutoMovieExportError[] = [];
      releaseSafely(cleanup);
      return success(
        {
          report: structuredClone(audit),
          files,
          cleanupError: cleanup[0],
        },
        errors,
      );
    } catch (cause) {
      return rethrowAfterRelease(cause);
    } finally {
      if (generation !== null) releaseSafely(errors);
    }
  }

  function active(): boolean {
    return generation !== null &&
      generation.revision === report.request.revision;
  }

  function expired(): IAutoMovieExportError {
    return exportError(
      "revision",
      "revision",
      report.request.revision,
      "An unused pinned generation",
      "The operation has ended or its generation changed.",
      "Admit the requested generation again.",
    );
  }

  function failure(errors: IAutoMovieExportError[]): IAutoMovieResult.IFailure<
    IAutoMovieExportReport, IAutoMovieExportError
  > {
    return { success: false, value: structuredClone(audit), errors };
  }

  /** A result with each finding that no earlier step has told. */
  function success<T>(
    value: T,
    errors: readonly IAutoMovieExportError[],
  ): IAutoMovieResult.ISuccess<T, IAutoMovieExportError> {
    const warnings: IAutoMovieExportError[] = [];
    for (const error of errors) {
      const key: string = JSON.stringify(error);
      if (known.has(key)) continue;
      known.add(key);
      warnings.push(error);
    }
    return { success: true, value, ...(warnings.length ? { warnings } : {}) };
  }

  /** Hold the decisions of the writer against the required features, grants and budgets. */
  function judge(
    request: IAutoMovieExportRequest,
    outcomes: readonly IAutoMovieExportOutcome[],
    errors: IAutoMovieExportError[],
  ): void {
    const missing: Set<AutoMovieExportFeature> = new Set(
      report.request.required,
    );
    for (const item of outcomes)
      if (item.destination !== null && item.status !== "unsupported")
        missing.delete(item.feature);
    for (const feature of missing)
      errors.push(exportError("loss", "required", feature, "A represented output feature",
        "No writer produced this required channel.", "Choose a compatible subject and evaluation."));
    const checked = catalog.compiler().film.admitDelivery({
      request,
      capture: report.capture,
      resources: report.resources,
      outcomes: [...outcomes],
      localTracks: true,
    });
    const losses: readonly IAutoMovieExportError[] = [
      ...(checked.success ? [] : checked.errors),
      ...(checked.warnings ?? []),
    ];
    // The plan has judged the same losses of a track before its file was laid out.
    const judged: Set<string> = new Set(
      losses.filter(({ kind }): boolean => kind === "loss").map(
        ({ path }): string => path,
      ),
    );
    for (let i: number = errors.length - 1; i >= 0; --i)
      if (errors[i]!.kind === "loss" && judged.has(errors[i]!.path))
        errors.splice(i, 1);
    errors.push(...losses);
  }

  function dispose(): void {
    if (generation === null) return;
    generation = null;
    clearCatalog();
    layout = null;
    film = undefined;
    try {
      delivery?.release();
      delivery = undefined;
      identities = [];
    } finally {
      release();
    }
  }

  function clearCatalog(): void {
    catalog.appearances.clear();
    catalog.models.clear();
    catalog.scenes.clear();
    catalog.clips.clear();
    catalog.resources.clear();
  }

  function releaseSafely(errors: IAutoMovieExportError[]): void {
    try {
      dispose();
    } catch {
      errors.push(
        exportError(
          "resource",
          "source.release",
          null,
          "A nonthrowing release",
          "The provider failed to release the capture.",
          "Repair the provider's cleanup operation.",
        ),
      );
    }
  }

  function rethrowAfterRelease(cause: unknown): never {
    try {
      dispose();
    } catch (cleanup) {
      throw new AggregateError(
        [cause, cleanup],
        "Export and source release both failed.",
        { cause },
      );
    }
    throw cause;
  }
}

/**
 * Extract relative non-data URIs referenced by `buffers` and `images` of a
 * glTF JSON or GLB container without loading unrelated repository resources.
 */
function referencedGltfUris(bytes: Uint8Array): string[] {
  let jsonBytes: Uint8Array = bytes;
  if (bytes.byteLength >= 20) {
    const view: DataView = new DataView(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength,
    );
    // GLB header: magic "glTF" (0x46546c67), chunk 0 type "JSON" (0x4e4f534a).
    if (
      view.getUint32(0, true) === 0x46546c67 &&
      view.getUint32(16, true) === 0x4e4f534a
    ) {
      const length: number = view.getUint32(12, true);
      if (20 + length > bytes.byteLength) return [];
      jsonBytes = bytes.subarray(20, 20 + length);
    }
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(jsonBytes));
  } catch {
    return [];
  }
  if (typeof parsed !== "object" || parsed === null) return [];
  const doc: Record<string, unknown> = parsed as Record<string, unknown>;
  const uris: string[] = [];
  for (const field of ["buffers", "images"] as const) {
    const entries: unknown = doc[field];
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      if (typeof entry !== "object" || entry === null) continue;
      const uri: unknown = (entry as Record<string, unknown>).uri;
      if (
        typeof uri === "string" &&
        uri.length > 0 &&
        !uri.startsWith("data:")
      )
        uris.push(uri);
    }
  }
  return uris;
}
