import { createHash, type Hash } from "node:crypto";
import { createReadStream } from "node:fs";

/** Stream a file into a lowercase SHA-256 digest. */
export async function hashFile(file: string): Promise<string> {
  const hash: Hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}
