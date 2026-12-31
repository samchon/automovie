import type { IAutoMovieWorkObserver } from "@automovie/interface";

/** Hold the temporary vectors of one calculation through its last use, including failure. */
export function withPoseScratch<T>(
  work: IAutoMovieWorkObserver | undefined,
  run: (allocate: (size: number) => Float64Array) => T,
): T {
  if (!work) return run(allocate);
  const releases: (() => void)[] = [];
  try {
    return run((size) => {
      if (size > 0)
        releases.push(work.reserve(size * Float64Array.BYTES_PER_ELEMENT));
      return allocate(size);
    });
  } finally {
    for (let i = releases.length - 1; i >= 0; --i) releases[i]!();
  }
}

function allocate(size: number): Float64Array {
  return new Float64Array(size);
}
