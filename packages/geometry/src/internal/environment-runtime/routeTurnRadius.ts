import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";

/** Complete each straight run only at a bend, support break or destination. */
export function routeTurnRadius(
  incoming: routeTurnRadius.IRun | undefined,
  legs: readonly (routeTurnRadius.ILeg | null)[],
  finish: boolean,
  reversible: boolean,
): { radius: number; run: routeTurnRadius.IRun | undefined } {
  let run = incoming;
  let radius = Infinity;
  function close(exit: number): void {
    // Both tangencies consume the same straight run, by R tan(angle / 2) each.
    if (run && run.entry + exit > 0)
      radius = Math.min(radius, run.length / (run.entry + exit));
  }
  for (const leg of legs) {
    if (!leg) {
      close(0);
      run = undefined;
      continue;
    }
    let entry = 0;
    if (run) {
      const cross = Math.abs(run.x * leg.z - run.z * leg.x);
      const dot = run.x * leg.x + run.z * leg.z;
      if (cross === 0 && dot >= 0 && run.to.x === leg.from.x && run.to.z === leg.from.z) {
        // The two endpoints determine the whole run, independent of segmentation.
        const length = horizontalDistance(run.from, leg.to);
        run = { ...run, to: leg.to, length };
        continue;
      }
      if (cross === 0) {
        if (dot < 0 && !reversible) radius = 0;
      } else {
        entry = dot < 0 ? (1 - dot) / cross : cross / (1 + dot);
      }
      close(entry);
    }
    run = { ...leg, entry };
  }
  if (finish) {
    close(0);
    run = undefined;
  }
  return { radius, run };
}

export namespace routeTurnRadius {
  export interface ILeg {
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;
    readonly length: number;
    readonly x: number;
    readonly z: number;
  }

  export interface IRun extends ILeg {
    readonly entry: number;
  }

  export function leg(from: IAutoMovieVector3, to: IAutoMovieVector3): ILeg | undefined {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const length = hypotBinary64(dx, dz);
    if (!length) return undefined;
    // Differences or their norm can overflow before normalization.
    if (length === Infinity) {
      const sx = to.x / 4 - from.x / 4;
      const sz = to.z / 4 - from.z / 4;
      const norm = hypotBinary64(sx, sz);
      return { from, to, length, x: sx / norm, z: sz / norm };
    }
    return { from, to, length, x: dx / length, z: dz / length };
  }

  /** Equal continuations can share a label only if their open runs fit at least as well. */
  export function covers(a: IRun | undefined, b: IRun | undefined): boolean {
    return a === undefined ? b === undefined : (b !== undefined && a.x === b.x && a.z === b.z &&
      a.to.x === b.to.x && a.to.z === b.to.z && a.entry <= b.entry && a.length >= b.length);
  }
}
