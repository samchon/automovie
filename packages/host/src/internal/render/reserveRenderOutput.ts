import * as fs from "node:fs/promises";
import * as path from "node:path";
import { setTimeout as wait } from "node:timers/promises";

import { isProcessAlive } from "../file/isProcessAlive";
import { readErrorCode } from "../file/readErrorCode";
import { releaseRenderOutput } from "./releaseRenderOutput";

/**
 * Atomically claim a render output with a process ticket.
 *
 * A failed try means that another render changed the reservation, or that
 * Windows still holds the folder open. Both end by themselves, so the claim is
 * repeated until it succeeds, a living process owns the output, or `patience`
 * has passed.
 */
export async function reserveRenderOutput(
  staging: string,
  reservation: string,
  out: string,
  patience: number = PATIENCE,
): Promise<string> {
  const pending: string = path.join(staging, "reservation");
  const ticket: string =
    "owner-" + process.pid + "-" + path.basename(staging);
  await fs.mkdir(pending);
  await fs.writeFile(path.join(pending, ticket), "");
  const started: number = performance.now();
  for (;;) {
    try {
      await fs.rename(pending, reservation);
      return ticket;
    } catch (cause) {
      const entries: string[] = await fs
        .readdir(reservation)
        .catch((error: unknown): string[] => {
          if (readErrorCode(error) !== "ENOENT") throw cause;
          return [];
        });
      const owner: string | undefined =
        entries.length === 1 ? entries[0] : undefined;
      const pid: number = Number(
        /^owner-(\d+)-\.[a-z]+-[a-z0-9]+$/iu.exec(owner ?? "")?.[1],
      );
      if (
        entries.length !== 0 &&
        (!Number.isSafeInteger(pid) ||
          pid < 1 ||
          isProcessAlive(pid))
      )
        throw Object.assign(new Error("Another render has reserved " + out, { cause }), {
          code: "AUTOMOVIE_RESERVED",
        });
      await releaseRenderOutput(reservation, owner);
      if (performance.now() - started >= patience)
        throw new Error(
          `Could not reserve ${out} within ${patience} ms: ${cause instanceof Error ? cause.message : String(cause)}`,
          { cause },
        );
      await wait(PAUSE);
    }
  }
}

/**
 * Milliseconds to keep trying. A choice, not a measurement: a person at the
 * terminal can wait this long.
 */
const PATIENCE: number = 10_000;

/** Milliseconds between two tries, so that waiting does not use a processor. */
const PAUSE: number = 20;
