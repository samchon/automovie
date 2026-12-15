import * as fs from "node:fs/promises";
import * as path from "node:path";

import { readErrorCode } from "../file/readErrorCode";

/** Remove the specific process ticket when given, then remove an empty reservation. */
export async function releaseRenderOutput(
  reservation: string,
  ticket: string | undefined,
): Promise<void> {
  if (ticket !== undefined)
    await fs
      .unlink(path.join(reservation, ticket))
      .catch((error: unknown): void => {
        if (readErrorCode(error) !== "ENOENT") throw error;
      });
  await removeEmptyReservation(reservation);
}

/** Leave any ticket installed by a later invocation in place. */
async function removeEmptyReservation(reservation: string): Promise<void> {
  await fs.rmdir(reservation).catch((error: unknown): void => {
    const code: unknown = readErrorCode(error);
    if (code !== "ENOENT" && code !== "ENOTEMPTY" && code !== "EEXIST")
      throw error;
  });
}
