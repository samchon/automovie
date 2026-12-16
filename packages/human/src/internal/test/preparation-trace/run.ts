import { createHash } from "node:crypto";
import { parseArgs } from "node:util";
import { getEnvironmentData, setEnvironmentData } from "node:worker_threads";

import type { IHumanTracePoolFactory } from "@automovie/config";

import type { IHumanSkinArchiveHost } from "../../../executable/IHumanSkinArchiveHost";
import { prepareHumanSkinArchive } from "../../../executable/prepareHumanSkinArchive";
import { traceHumanSkinPreparation } from "../../../executable/traceHumanSkinPreparation";
import type { IHumanPreparationReport } from "../../preparation-trace/IHumanPreparationReport";
import type { IHumanPreparationTrace } from "../../preparation-trace/IHumanPreparationTrace";
import { createHumanPreparationTrace } from "../../preparation-trace/createHumanPreparationTrace";
import { summarizeHumanWorkerSlices } from "../../preparation-trace/summarizeHumanWorkerSlices";
import type { IHumanContactExecutor } from "../../self-contact/IHumanContactExecutor";
import { checkTracePair } from "./checkTracePair";
import { humanTraceFailures } from "./humanTraceFailures";
import { workerTrace } from "./workerTrace";

/**
 * Run one fresh preparation from the test workspace.
 * Pass --subject <posed capture> --workers <count> and optionally --trace.
 * --cancel-at <phase> requests cooperative cancellation at a phase boundary.
 * Keep the result on stdout. Never publish a benchmark archive into the cache.
 */
export async function run(
  createPool: IHumanTracePoolFactory<
    ReturnType<typeof prepareHumanSkinArchive.createWorkerDispatch>,
    IHumanContactExecutor
  >,
  bundleWorker: () => string,
): Promise<void> {
  const { values } = parseArgs({
    options: {
      subject: { type: "string" },
      workers: { type: "string", default: "0" },
      trace: { type: "boolean" },
      "check-pair": { type: "boolean" },
      "cancel-at": { type: "string" },
    },
  });
  if (values["check-pair"]) {
    await checkTracePair(createPool, bundleWorker());
    return;
  }
  if (values.subject === undefined || !/^\d+$/u.test(values.workers))
    throw new Error("Provide --subject <posed capture> and --workers <count>");
  const { workerCount, profile, open } = createPool(
    Number(values.workers),
    values.trace === true,
    prepareHumanSkinArchive.createWorkerDispatch,
  );
  const workerScript: string = workerCount === 0 ? "" : bundleWorker();
  const controller: AbortController = new AbortController();
  const previous = getEnvironmentData(workerTrace.TRACE_KEY);
  const start: number = performance.now();
  const trace: IHumanPreparationTrace | undefined =
    values.trace ? createHumanPreparationTrace(workerTrace.sampleThread) : undefined;
  const lanes: SharedArrayBuffer | undefined =
    profile ? workerTrace.createWorkerTrace(workerCount) : undefined;
  let pool: IHumanTracePoolFactory.IPool<IHumanContactExecutor> | undefined;
  let result: ReturnType<typeof traceHumanSkinPreparation> | undefined;
  let outcome: IHumanPreparationReport["outcome"] = "complete";
  const errors: string[] = [];
  try {
    if (workerCount > 0) {
      setEnvironmentData(workerTrace.TRACE_KEY, lanes);
      pool = await open(workerScript);
      if (pool.workerCount !== workerCount || typeof pool.runPieces !== "function")
        throw new Error("Incompatible preparation pool");
    }
    trace?.lap("setup");
    const host: IHumanSkinArchiveHost = {
      digest: (payload: Uint8Array): Uint8Array =>
        createHash("sha256").update(payload).digest(),
      runContact: pool?.runContact,
      runPieces: pool?.runPieces,
      onPhase: !pool && !values["cancel-at"] ? undefined : (name: string): void => {
        if (name === values["cancel-at"]) controller.abort();
        controller.signal.throwIfAborted();
        if (name === "construction" || name === "pieces") pool?.prepare?.();
      },
    };
    result = traceHumanSkinPreparation(values.subject, host, trace);
    if (values["cancel-at"] !== undefined)
      throw new Error("Requested cancellation phase was never reached");
  } catch (error) {
    const causes: unknown[] = humanTraceFailures(error);
    outcome = controller.signal.aborted && causes[0] === controller.signal.reason
      ? "cancelled" : "failed";
    for (const cause of causes) errors.push(String(cause));
    trace?.lap("interrupted");
  } finally {
    try {
      if (lanes !== undefined) workerTrace.beginTeardown(lanes);
      await pool?.close();
    } catch (error) {
      for (const cause of humanTraceFailures(error)) errors.push(String(cause));
      outcome = "failed";
    } finally {
      if (workerCount > 0) setEnvironmentData(workerTrace.TRACE_KEY, previous);
    }
  }
  const report: IHumanPreparationReport | undefined = trace?.finish(outcome);
  const elapsedMs: number = performance.now() - start;
  const peakRssKiB: number = process.resourceUsage().maxRSS;
  const worker = lanes === undefined ? undefined : workerTrace.readWorkerTrace(lanes);
  const occupied = worker === undefined ? undefined : summarizeHumanWorkerSlices(worker.slices);
  console.log(JSON.stringify({
    subject: values.subject, workerCount, outcome, errors, elapsedMs, peakRssKiB,
    result: outcome === "complete" ? result : undefined,
    report, profile, worker, occupied,
  }));
  if (outcome === "failed" || errors.length > 1 || worker?.missing || profile?.truncated ||
      (outcome === "complete" && worker !== undefined &&
        (!worker.slices.length || occupied?.failures)))
    process.exitCode = 1;
}
