import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";

/** Public file operations for the CLI. */
export namespace AutoMovieCliFile {
  /**
   * Stream a file's bytes into a lowercase SHA-256 digest; reject when reading
   * the file fails.
   */
  export async function hash(file: string): Promise<string> {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(file)) hash.update(chunk);
    return hash.digest("hex");
  }
}
