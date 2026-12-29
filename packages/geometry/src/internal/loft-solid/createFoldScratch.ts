import { createNearestScratch } from "./createNearestScratch";

interface IFoldScratch {
  readonly nearest: ReturnType<typeof createNearestScratch>;
  readonly hitScratch: Float64Array;
  readonly gatherStack: Int32Array;
  readonly gatherKept: Int32Array;
}

/** The shrinking-ball passes for one skin share these buffers. */
export function createFoldScratch(): IFoldScratch {
  return {
    nearest: createNearestScratch(),
    hitScratch: new Float64Array(3),
    gatherStack: new Int32Array(128),
    gatherKept: new Int32Array(32),
  };
}
