import type { IFfmpegInput } from "./IFfmpegInput";

/** Hand chunks from a writer to one reader, one at a time and in order. */
export function createFfmpegInput(): IFfmpegInput {
  const queued: ILent[] = [];
  let lent: ILent | undefined;
  let reader: IReader | undefined;
  let ended: boolean = false;
  let failure: Error | undefined;

  function next(): Promise<IteratorResult<Uint8Array, undefined>> {
    // Asking for more says that the process has taken the previous chunk.
    lent?.resolve();
    lent = undefined;
    if (failure !== undefined) return Promise.reject(failure);
    lent = queued.shift();
    if (lent !== undefined)
      return Promise.resolve({ done: false, value: lent.chunk });
    if (ended) return Promise.resolve({ done: true, value: undefined });
    return new Promise(
      (
        resolve: IReader["resolve"],
        reject: (error: Error) => void,
      ): void => {
        reader = { resolve, reject };
      },
    );
  }
  return {
    write(chunk: Uint8Array): Promise<void> {
      if (failure !== undefined) return Promise.reject(failure);
      return new Promise<void>(
        (resolve: () => void, reject: (error: Error) => void): void => {
          const item: ILent = { chunk, resolve, reject };
          if (reader === undefined) queued.push(item);
          else {
            lent = item;
            reader.resolve({ done: false, value: chunk });
            reader = undefined;
          }
        },
      );
    },
    end(): void {
      ended = true;
      reader?.resolve({ done: true, value: undefined });
      reader = undefined;
    },
    fail(error: Error): void {
      failure ??= error;
      lent?.reject(failure);
      lent = undefined;
      for (const item of queued.splice(0)) item.reject(failure);
      reader?.reject(failure);
      reader = undefined;
    },
    [Symbol.asyncIterator]: (): AsyncIterator<Uint8Array, undefined> => ({
      next,
    }),
  };
}

/** One chunk whose writer waits until the reader has taken it. */
interface ILent {
  chunk: Uint8Array;
  resolve: () => void;
  reject: (error: Error) => void;
}

/** A reader that waits for the next chunk. */
interface IReader {
  resolve: (result: IteratorResult<Uint8Array, undefined>) => void;
  reject: (error: Error) => void;
}
