import { hashFile } from "../internal/file/hashFile";

/** Public file operations for the CLI. */
export namespace AutoMovieHostFile {
  /**
   * Stream a file's bytes into a lowercase SHA-256 digest; reject when reading
   * the file fails.
   */
  export async function hash(file: string): Promise<string> {
    return hashFile(file);
  }
}
