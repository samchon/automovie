import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  AutoMovieExportFeature,
  IAutoMovieExportAdmission,
  IAutoMovieExportDelivery,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieExportOutcome,
  IAutoMovieExportPrepared,
  IAutoMovieExportReport,
  IAutoMovieExportResource,
  IAutoMovieExportSignal,
  IAutoMovieExportSource,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IExportCatalog } from "../admission/IExportCatalog";
import { compareExportOutcomes } from "../admission/compareExportOutcomes";
import { exportError } from "../admission/exportError";
import type { IDeliveryDocument } from "./IDeliveryDocument";
import { deliveryContent } from "./deliveryContent";
import type { IGltfBatch } from "./IGltfBatch";
import type { IGltfLayout } from "./IGltfLayout";
import { planGltfLayout } from "./planGltfLayout";
import { prepareGltfBatch } from "./prepareGltfBatch";
import { writeGltf } from "./writeGltf";

/** Transfer a single lease from admission to preview to a completed write. */
export function createExportAdmission(
  report: IAutoMovieExportReport,
  generation: IAutoMovieExportSource.IGeneration | null,
  release: () => void,
  catalog: IExportCatalog,
  names: "source" | "none",
): IAutoMovieExportAdmission {
  let delivery: IAutoMovieFilmDeliveryPlan | undefined;
  let identities: IDeliveryDocument[] = [];
  let started: boolean = false;
  let transferred: boolean = false;
  let layout: IGltfBatch<IGltfLayout> | null = null;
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
      const pending: Map<string, ((bytes: Uint8Array<ArrayBuffer>) => void)[]> = new Map();
      if (interrupted()) return failure(errors);
      const outcomes: IAutoMovieExportOutcome[] = [];
      let capture: (() => void) | undefined;
      const batch: ReturnType<typeof prepareGltfBatch> = prepareGltfBatch(
        report,
        generation,
        pending,
        outcomes,
        errors,
        catalog,
        interruption,
        (evaluate): void => { capture = evaluate; },
        (plan, documents): void => { delivery = plan; identities = documents; },
        names,
      );
      clearCatalog();
      if (interrupted()) return failure(errors);
      if (errors.length > 0) {
        // A production only publishes its shot outcomes after capture.
        if (report.request.type !== "production") checkRequired();
        return failure(errors);
      }
      for (const resource of report.resources) {
        const bindings: ((bytes: Uint8Array<ArrayBuffer>) => void)[] | undefined = pending.get(
          resource.id,
        );
        if (bindings === undefined) continue;
        if (interrupted()) return failure(errors);
        let bytes: Uint8Array | null;
        try {
          bytes =
            resolve === undefined ? null : await resolve(structuredClone(resource));
        } catch {
          bytes = null;
        }
        if (interrupted()) return failure(errors);
        const owned: Uint8Array<ArrayBuffer> | null = bytes !== null && bytes.length === resource.bytes
          ? new Uint8Array(bytes)
          : null;
        if (
          owned === null ||
          AutoMovieGeometryPicture.digestAutoMovieBytes(owned) !== resource.digest
        )
          errors.push(exportError("resource", "resources", resource.id, "The captured bytes",
            "The resource is unavailable or its length or digest changed.",
            "Resolve the admitted resource revision."));
        else for (const bind of bindings) bind(owned);
        pending.delete(resource.id);
      }
      if (pending.size > 0)
        errors.push(exportError("resource", "resources", pending.size, "Admitted image references",
          "The prepared asset contains undeclared images.", "Capture the full image closure."));
      if (errors.length > 0) return failure(errors);
      capture?.();
      if (interrupted()) return failure(errors);
      const measured: boolean = errors.length === 0;
      if (measured || errors.some((error) => error.kind === "interval" && error.path === "clips"))
        checkRequired();
      function checkRequired(): void {
        if (!report.request.required.length) return;
        const missing: Set<AutoMovieExportFeature> = new Set(
          report.request.required,
        );
        for (const item of outcomes) {
          if (item.destination !== null && item.status !== "unsupported")
            missing.delete(item.feature);
          if (missing.size === 0) break;
        }
        for (const feature of missing)
          errors.push(exportError("loss", "required", feature, "A represented output feature",
            "No writer produced this required channel.", "Choose a compatible subject and evaluation."));
      }
      outcomes.sort(compareExportOutcomes);
      if (measured) {
        const checked = catalog.compiler().film.admitDelivery({
          request: report.request,
          capture: report.capture,
          resources: report.resources,
          outcomes,
          localTracks: true,
        });
        if (!checked.success) errors.push(...checked.errors);
      }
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
        { ...report, activeCamera: report.request.type === "production" ? undefined : batch.documents[0]?.value.activeCamera, outcomes };
      if (errors.length > 0) return failure(errors);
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
      if (interrupted()) return failure(errors);
      layout = { documents, manifest: batch.manifest };
      const value: IAutoMovieExportPrepared = {
        report: structuredClone(audit),
        bytes: total,
        write,
        dispose,
      };
      transferred = true;
      return { success: true, value };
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
          errors.push(exportError("binding", prefix + emitted[0]!.name, null,
            "A readable glTF document and its complete resident buffers",
            cause instanceof Error ? cause.message : "The delivery could not be decoded.",
            "Rebuild the destination from the same generation."));
          return failure(errors);
        }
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
      const film = catalog.compiler().film;
      const receipt = film.assessDelivery(delivery, { channels, resources });
      if (!receipt.success) {
        for (const issue of receipt.errors) errors.push(issue);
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
          audit = { ...audit, outcomes: [...retained, ...observed].sort(compareExportOutcomes) };
        }
        return failure(errors);
      }
      if (receipt.value.type !== "accepted") {
        receipt.value.release();
        errors.push(exportError("loss", "delivery", null, "Accepted decoded tracks",
          "The encoded files require a revised delivery plan.",
          "Prepare a new delivery with the required refinement."));
        return failure(errors);
      }
      if (plan.manifest) files.push(plan.manifest);
      releaseSafely(errors);
      return {
        success: true,
        value: {
          report: structuredClone(audit),
          files,
          cleanupError: errors[0],
        },
      };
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

  function dispose(): void {
    if (generation === null) return;
    generation = null;
    clearCatalog();
    layout = null;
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
