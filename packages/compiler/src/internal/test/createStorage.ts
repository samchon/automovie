import type { IAutoMovieCompilerStorage } from "@automovie/interface";

/** A store in memory that counts what is asked of it. */
export function createStorage(): IAutoMovieCompilerStorage & {
  readonly objects: Map<string, IAutoMovieCompilerStorage.IStored>;
  readonly calls: string[];
} {
  const objects: Map<string, IAutoMovieCompilerStorage.IStored> = new Map();
  const calls: string[] = [];
  return {
    objects, calls,
    read(address): Promise<IAutoMovieCompilerStorage.IStored | null> {
      calls.push("read");
      return Promise.resolve(objects.get(address) ?? null);
    },
    store({ address, expected, bytes }): Promise<boolean> {
      calls.push("store");
      if ((objects.get(address)?.generation ?? null) !== expected) return Promise.resolve(false);
      objects.set(address, { generation: String(calls.length), bytes: bytes.slice(), size: bytes.length });
      return Promise.resolve(true);
    },
  };
}
