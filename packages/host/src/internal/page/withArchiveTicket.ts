import { mkdtemp, rm } from "node:fs/promises";
import * as path from "node:path";
import { setTimeout } from "node:timers/promises";

import { readErrorCode } from "../file/readErrorCode";
import { releaseRenderOutput } from "../render/releaseRenderOutput";
import { reserveRenderOutput } from "../render/reserveRenderOutput";

/** Serialize mutations with compiler publication. Maintenance skips busy entries. */
export async function withArchiveTicket<T>(
  file: string,
  wait: boolean,
  run: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T | undefined> {
  signal?.throwIfAborted();
  const lock = file + ".lock";
  const staging = await mkdtemp(path.join(path.dirname(file), ".archive-"));
  let ticket: string | undefined;
  let value: T | undefined;
  const failures: unknown[] = [];
  try {
    const started = performance.now();
    for (;;) {
      signal?.throwIfAborted();
      try {
        ticket = await reserveRenderOutput(staging, lock, file);
        break;
      } catch (error) {
        if (readErrorCode(error) !== "AUTOMOVIE_RESERVED") throw error;
        if (!wait) break;
        // Match render reservation patience (10 s) and polling interval
        // (20 ms). A busy target then fails without changing its owner.
        if (performance.now() - started >= 10_000) throw error;
        await setTimeout(20, undefined, { signal });
        await rm(path.join(staging, "reservation"), { recursive: true, force: true });
      }
    }
    if (ticket !== undefined) value = await run();
  } catch (cause) {
    failures.push(cause);
  }
  const cleanup = await Promise.allSettled([
    ticket === undefined ? undefined : releaseRenderOutput(lock, ticket),
    rm(staging, { recursive: true, force: true }),
  ]);
  for (const result of cleanup)
    if (result.status === "rejected") failures.push(result.reason);
  if (failures.length > 1)
    throw new AggregateError(failures, "Archive mutation failed.", { cause: failures[0] });
  if (failures.length) throw failures[0];
  return value;
}
