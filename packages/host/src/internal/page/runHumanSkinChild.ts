import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import {
  isMainThread,
  workerData,
  type ResourceLimits,
} from "node:worker_threads";

import type { IHumanSkinContactRunner } from "./IHumanSkinContactRunner";
import type { IHumanSkinContactWorkerDispatch } from "./IHumanSkinContactWorkerDispatch";
import type { IHumanSkinContactWorkerPool } from "./IHumanSkinContactWorkerPool";
import type { IHumanSkinContactWorkerPoolProfile } from "./IHumanSkinContactWorkerPoolProfile";
import { createHumanSkinContactWorkerPool } from "./createHumanSkinContactWorkerPool";
import { createHumanSkinContactWorkerPoolProfile } from "./createHumanSkinContactWorkerPoolProfile";
import { resolveContactWorkerCount } from "./resolveContactWorkerCount";
import { resolveContactWorkerResourceLimits } from "./resolveContactWorkerResourceLimits";
import { runHumanSkinContactWorker } from "./runHumanSkinContactWorker";

/**
 * Bundled child-process entry executed by `runHumanSkinPreparation`.
 *
 * When re-entered inside a `worker_threads` worker spawned from the same CJS
 * bundle (`__filename`), executes `runHumanSkinContactWorker` over the entry's
 * companion `createWorkerDispatch()` factory. On the child's main thread,
 * reads `{ spec, output, workers, timeoutMs }` from stdin, optionally creates
 * the deterministic `worker_threads` contact pool (skipping worker startup
 * entirely when `workerCount === 0` or the entry exports no worker dispatcher),
 * invokes `prepareHumanSkinArchive(spec, host)`, writes the archive bytes, and
 * prints the single machine-read report line to stdout.
 */
export async function runHumanSkinChild(
  entry: IPrepareHumanSkinArchiveEntry,
  bundleFilename: string,
  reportSentinel: string,
): Promise<void> {
  if (
    !isMainThread &&
    typeof workerData === "object" &&
    workerData !== null &&
    (workerData as { kind?: unknown }).kind ===
      "automovie-human-contact-worker"
  ) {
    if (typeof entry.createWorkerDispatch !== "function")
      throw new Error(
        "the preparation entry exports no createWorkerDispatch function",
      );
    runHumanSkinContactWorker(entry.createWorkerDispatch);
    return;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  const input: {
    spec: unknown;
    output: string;
    workers?: number;
    timeoutMs?: number;
  } = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (typeof entry !== "function")
    throw new Error(
      "the preparation entry exports no prepareHumanSkinArchive function",
    );

  const createDispatch: (() => IHumanSkinContactWorkerDispatch) | undefined =
    typeof entry.createWorkerDispatch === "function"
      ? entry.createWorkerDispatch
      : undefined;
  const requestedWorkers: number | undefined =
    typeof input.workers === "number" ? input.workers : undefined;
  const workerCount: number =
    createDispatch === undefined
      ? 0
      : resolveContactWorkerCount(
          requestedWorkers,
          undefined,
          undefined,
          autoContactWorkerCap(input.spec),
        );
  const batchTimeoutMs: number | undefined =
    input.timeoutMs === undefined
      ? undefined
      : Math.min(input.timeoutMs, MAX_CONTACT_BATCH_TIMEOUT_MS);
  const resourceLimits: ResourceLimits | undefined =
    resolveContactWorkerResourceLimits(process.availableMemory(), workerCount);
  const enableWorkerProfile: boolean =
    process.env.AUTOMOVIE_HUMAN_WORKER_PROFILE === "1" ||
    process.env.AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE === "1" ||
    process.env.AUTOMOVIE_HUMAN_REALIZATION_PROFILE === "1";
  const workerProfile: IHumanSkinContactWorkerPoolProfile | undefined =
    enableWorkerProfile ? createHumanSkinContactWorkerPoolProfile() : undefined;
  if (workerProfile !== undefined) {
    workerProfile.workerCount = workerCount;
    workerProfile.deferReady = createDispatch !== undefined && workerCount >= 1;
  }
  const pool: IHumanSkinContactWorkerPool | undefined =
    createDispatch !== undefined && workerCount >= 1
      ? await createHumanSkinContactWorkerPool({
          workerCount,
          workerScript: bundleFilename,
          timeoutMs: batchTimeoutMs,
          deferReady: true,
          deferSpawn: true,
          ...(resourceLimits === undefined ? {} : { resourceLimits }),
          ...(workerProfile === undefined ? {} : { profile: workerProfile }),
          createFallbackDispatch: createDispatch,
        })
      : undefined;
  let prepared: { identity: string; archive: Uint8Array };
  try {
    prepared = await entry(input.spec, {
      digest: (payload: Uint8Array): Uint8Array =>
        createHash("sha256").update(payload).digest(),
      ...(pool === undefined
        ? {}
        : {
            runContact: pool.runContact,
            ...(pool.runPieces === undefined ? {} : { runPieces: pool.runPieces }),
            onPhase: (name: string): void => {
              if (name === "construction" || name === "pieces") pool.prepare?.();
            },
          }),
    });
  } finally {
    try {
      if (pool !== undefined) await pool.close();
    } finally {
      if (workerProfile !== undefined)
        process.stderr.write(
          `human.skin.stage ${JSON.stringify({
            phase: "worker.profile",
            profile: workerProfile,
          })}\n`,
        );
    }
  }
  writeFileSync(input.output, prepared.archive);
  process.stdout.write(
    `${reportSentinel} ${JSON.stringify({
      identity: prepared.identity,
      bytes: prepared.archive.byteLength,
    })}\n`,
  );
}

/** Cap individual worker-batch waits below the 30-minute child-process budget. */
const MAX_CONTACT_BATCH_TIMEOUT_MS: number = 10 * 60_000;

/**
 * Cap auto-resolved contact workers on LOD profiles where bilateral mirroring
 * yields two independent hinge jobs (at most 4-8 tasks per refinement wave),
 * avoiding redundant CJS bundle re-parses and idle per-worker region indices.
 */
const MAX_LOD_CONTACT_WORKERS: number = 4;

/** Derive an auto-resolution worker ceiling from known pre-realization spec flags. */
function autoContactWorkerCap(spec: unknown): number | undefined {
  if (typeof spec !== "object" || spec === null || Array.isArray(spec))
    return undefined;
  const record: Record<string, unknown> = spec as Record<string, unknown>;
  if (record.contact === false) return 0;
  if (record.grid !== undefined) return MAX_LOD_CONTACT_WORKERS;
  return undefined;
}

interface IPrepareHumanSkinArchiveEntry {
  (
    spec: unknown,
    host?: {
      readonly digest: (payload: Uint8Array) => Uint8Array;
      runPieces?<T>(
        tasks: readonly unknown[],
        body: () => T,
      ): [T, unknown[]];
      readonly runContact?: IHumanSkinContactRunner;
      readonly onPhase?: (name: string) => void;
    },
  ):
    | { identity: string; archive: Uint8Array }
    | Promise<{ identity: string; archive: Uint8Array }>;
  readonly createWorkerDispatch?: () => IHumanSkinContactWorkerDispatch;
}
