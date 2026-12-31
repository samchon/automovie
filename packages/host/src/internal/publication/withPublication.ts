import { mkdtemp, rm } from "node:fs/promises";
import * as path from "node:path";

import { releaseRenderOutput } from "../render/releaseRenderOutput";
import { reserveRenderOutput } from "../render/reserveRenderOutput";
import type { IPublicationGuard } from "./IPublicationGuard";
import { preparePublicationGuard } from "./preparePublicationGuard";
import { verifyPublicationGuard } from "./verifyPublicationGuard";

/**
 * Hold a process ticket from staging through installation and cleanup. Retain
 * originals after a failed restore. A replaced directory no longer belongs
 * to this operation, even if it has a child with the same random name.
 */
export async function withPublication<T>(
  props: {
    readonly root?: string;
    readonly output: string;
    readonly report?: string;
    readonly prefix: string;
    readonly reservation: string;
  },
  run: (stage: {
    readonly staging: string;
    readonly guard: IPublicationGuard;
    readonly retained: string[];
    readonly checkStage: () => Promise<void>;
  }) => Promise<T>,
): Promise<T> {
  const { output, report, reservation, root } = props;
  const parent: string = path.dirname(output);
  const guard = await preparePublicationGuard({
    parent, root, create: true, targets: report === undefined ? [output] : [output, report],
  });
  const directory: IPublicationGuard = { ...guard, targets: [] };
  const staging: string = await mkdtemp(path.join(parent, props.prefix));
  const retained: string[] = [];
  let stage: IPublicationGuard | undefined;
  let ticket: string | undefined;
  const failures: unknown[] = [];
  let result!: T;
  try {
    const owned = await preparePublicationGuard({ root, parent: staging, targets: [] });
    stage = owned;
    const checkStage = (): Promise<void> => verifyPublicationGuard(owned);
    ticket = await reserveRenderOutput(staging, reservation, output);
    await verifyPublicationGuard(guard);
    result = await run({ staging, guard, retained, checkStage });
  } catch (error) {
    failures.push(error);
  } finally {
    if (stage && retained.length === 0) {
      try {
        await verifyPublicationGuard(stage);
        await rm(staging, { recursive: true });
      } catch (error) {
        failures.push(error);
      }
    }
    if (ticket !== undefined) {
      try {
        await verifyPublicationGuard(directory);
        await releaseRenderOutput(reservation, ticket);
      } catch (error) {
        failures.push(error);
      }
    }
  }
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1)
    throw new AggregateError(failures, `Publication of ${output} failed during cleanup. ${String(failures[0])}`, {
      cause: failures[0],
    });
  return result;
}
