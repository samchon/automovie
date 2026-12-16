import { createHash } from "node:crypto";
import { parseArgs } from "node:util";

import type { IHumanSkinArchiveHost } from "../../../executable/IHumanSkinArchiveHost";
import { traceHumanSkinPreparation } from "../../../executable/traceHumanSkinPreparation";
import type { IHumanPreparationReport } from "../../preparation-trace/IHumanPreparationReport";
import type { IHumanPreparationTrace } from "../../preparation-trace/IHumanPreparationTrace";
import { createHumanPreparationTrace } from "../../preparation-trace/createHumanPreparationTrace";
import { sampleThread } from "./sampleThread";
import { humanTraceFailures } from "./humanTraceFailures";

/**
 * Run one fresh preparation from the test workspace.
 * Pass --subject <posed capture> and optionally --trace.
 * --cancel-at <phase> requests cooperative cancellation at a phase boundary.
 * Keep the result on stdout. Never publish a benchmark archive into the cache.
 */
export function run(): void {
  const { values } = parseArgs({
    options: {
      subject: { type: "string" },
      trace: { type: "boolean" },
      "cancel-at": { type: "string" },
    },
  });
  if (values.subject === undefined)
    throw new Error("Provide --subject <posed capture>");
  const controller: AbortController = new AbortController();
  const start: number = performance.now();
  const trace: IHumanPreparationTrace | undefined =
    values.trace ? createHumanPreparationTrace(sampleThread) : undefined;
  let result: ReturnType<typeof traceHumanSkinPreparation> | undefined;
  let outcome: IHumanPreparationReport["outcome"] = "complete";
  const errors: string[] = [];
  try {
    trace?.lap("setup");
    const host: IHumanSkinArchiveHost = {
      digest: (payload: Uint8Array): Uint8Array =>
        createHash("sha256").update(payload).digest(),
      onPhase: !values["cancel-at"] ? undefined : (name: string): void => {
        if (name === values["cancel-at"]) controller.abort();
        controller.signal.throwIfAborted();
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
  }
  const report: IHumanPreparationReport | undefined = trace?.finish(outcome);
  const elapsedMs: number = performance.now() - start;
  const peakRssKiB: number = process.resourceUsage().maxRSS;
  console.log(JSON.stringify({
    subject: values.subject, outcome, errors, elapsedMs, peakRssKiB,
    result: outcome === "complete" ? result : undefined,
    report,
  }));
  if (outcome === "failed" || errors.length > 1) process.exitCode = 1;
}
