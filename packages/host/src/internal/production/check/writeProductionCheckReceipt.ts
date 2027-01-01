import * as fs from "node:fs/promises";
import * as path from "node:path";

import { readErrorCode } from "../../file/readErrorCode";

import { preparePublicationGuard } from "../../publication/preparePublicationGuard";
import { verifyPublicationGuard } from "../../publication/verifyPublicationGuard";
import { releaseRenderOutput } from "../../render/releaseRenderOutput";
import { reserveRenderOutput } from "../../render/reserveRenderOutput";

/**
 * Publish the latest receipt and preserve the first failure when requested.
 */
export async function writeProductionCheckReceipt(
  file: string,
  contents: string,
  retainFailure: boolean,
  signal?: AbortSignal,
): Promise<void> {
  signal?.throwIfAborted();
  const parent = path.dirname(file);
  const first = file.replace(/\.json$/u, ".first-failure.json");
  const guard = await preparePublicationGuard({
    parent,
    targets: retainFailure ? [file, first] : [file],
    create: true,
  });
  const staging = await fs.mkdtemp(path.join(parent, ".receipt-"));
  const temporary = path.join(staging, "receipt");
  const witness = path.join(staging, "first");
  const lock = file + ".lock";
  let ticket: string | undefined;
  let created = false;
  const failures: unknown[] = [];
  try {
    ticket = await reserveRenderOutput(staging, lock, file);
    await fs.writeFile(temporary, contents, { flag: "wx", signal });
    if (retainFailure) await fs.writeFile(witness, contents, { flag: "wx", signal });
    await verifyPublicationGuard(guard);
    signal?.throwIfAborted();
    if (retainFailure) {
      try {
        await fs.link(witness, first);
        created = true;
      } catch (error) {
        if (readErrorCode(error) !== "EEXIST") throw error;
      }
    }
    await fs.rename(temporary, file);
  } catch (cause) {
    failures.push(cause);
    if (created) await fs.unlink(first).catch((error: unknown) => failures.push(error));
  }
  const cleanup = await Promise.allSettled([
    fs.rm(staging, { recursive: true, force: true }),
    ticket === undefined ? undefined : releaseRenderOutput(lock, ticket),
  ]);
  for (const result of cleanup)
    if (result.status === "rejected") failures.push(result.reason);
  if (failures.length > 1)
    throw new AggregateError(failures, "Receipt publication failed.", { cause: failures[0] });
  if (failures.length) throw failures[0];
}
