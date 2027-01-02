import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

/** Create a temporary root outside the checkout, run with it and remove it afterwards. */
export async function withTempRoot<T>(
  prefix: string,
  run: (root: string) => Promise<T>,
): Promise<T> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  try {
    return await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
