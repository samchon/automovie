import { createNearestScratch } from "./createNearestScratch";
import type { ILoftSolid } from "./ILoftSolid";

interface IFoldScratch {
  readonly nearest: ReturnType<typeof createNearestScratch>;
  readonly hitScratch: Float64Array;
  readonly gatherStack: Int32Array;
  readonly gatherKept: Int32Array;
  solid?: ILoftSolid;
  middle?: { readonly x: number; readonly y: number; readonly z: number; readonly turns: number };
  middleClear?: number;
  middleClear2?: number;
  query?: Pick<ILoftSolid, "positions" | "triangles"> & {
    readonly solid: ILoftSolid;
    readonly root: number;
    readonly middle: { readonly x: number; readonly y: number; readonly z: number; readonly turns: number };
    readonly middleClear: number;
    hint?: number;
  };
  leafMiddle?: { x: number; y: number; z: number; readonly turns: number };
  leafQuery?: {
    solid: ILoftSolid;
    readonly root: number;
    readonly middle: { x: number; y: number; z: number; readonly turns: number };
    leaves: Int32Array;
    reach: number;
    hint?: number;
  };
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
