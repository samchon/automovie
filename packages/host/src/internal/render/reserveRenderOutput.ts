import * as fs from "node:fs/promises";
import * as path from "node:path";

import { readErrorCode } from "../file/readErrorCode";
import { releaseRenderOutput } from "./releaseRenderOutput";

/** Atomically claim a render output with a process ticket. */
export async function reserveRenderOutput(
  staging: string,
  reservation: string,
  out: string,
): Promise<string> {
  const pending: string = path.join(staging, "reservation");
  const ticket: string =
    "owner-" + process.pid + "-" + path.basename(staging);
  await fs.mkdir(pending);
  await fs.writeFile(path.join(pending, ticket), "");
  // Bound the number of races with another failed or completing reservation.
  for (let pass: number = 0; pass < 4; pass++) {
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
        /^owner-(\d+)-\.render-[a-z0-9]+$/iu.exec(owner ?? "")?.[1],
      );
      if (
        entries.length !== 0 &&
        (!Number.isSafeInteger(pid) ||
          pid < 1 ||
          processAlive(pid))
      )
        throw Object.assign(new Error("Another render has reserved " + out, { cause }), {
          code: "AUTOMOVIE_RESERVED",
        });
      await releaseRenderOutput(reservation, owner);
    }
  }
  throw new Error(
    "Could not reserve " +
      out +
      " while another render changed its reservation",
  );
}

/** Trust the operating system when it confirms a process has exited. */
function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (cause) {
    return !(
      cause instanceof Error &&
      "code" in cause &&
      cause.code === "ESRCH"
    );
  }
}
