import { link, mkdtemp, open, rmdir, unlink } from "node:fs/promises";
import path from "node:path";

import { readErrorCode } from "../file/readErrorCode";

/**
 * Publish one admitted artifact as complete JSON at an unused destination.
 */
export async function writeMotionTakeArtifact(
  destination: string,
  value: object,
): Promise<void> {
  const text: string = `${JSON.stringify(value, null, 2)}\n`;
  const staging: string = await mkdtemp(
    path.join(path.dirname(destination), ".motion-take-"),
  );
  const temporary: string = path.join(staging, "take.json");
  try {
    const handle: Awaited<ReturnType<typeof open>> = await open(
      temporary,
      "wx",
    );
    try {
      await handle.writeFile(text, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }

    // A link publishes the whole file and refuses any existing directory entry.
    await link(temporary, destination);
  } finally {
    await unlink(temporary).catch((error: unknown): void => {
      if (readErrorCode(error) !== "ENOENT") throw error;
    });
    await rmdir(staging);
  }
}
