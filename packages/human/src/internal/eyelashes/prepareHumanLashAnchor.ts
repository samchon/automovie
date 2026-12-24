import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLashAnchor } from "./IHumanLashAnchor";
import type { IHumanLashSurface } from "./IHumanLashSurface";
import { readHumanLashFrame } from "./readHumanLashFrame";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

/**
 * Prepare the search for the skin under points near one lid.
 *
 * A point is placed by least squares on whichever triangle near the lid lies
 * closest.
 *
 * @reference HumanGenProc crates/procedural/src/brows/surface.rs at 63a1591e (MIT), `Lid::anchor`: the
 *   least squares. It searches the quads of its margin, whose edges it knows by
 *   their exact depth, and a generated margin has no such quads.
 *
 * @param surface Rest skin.
 * @param rim Body vertices of the lid's back edge.
 * @param reach Distance from the rim that is searched, metres.
 */
export function prepareHumanLashAnchor(
  surface: Pick<IHumanLashSurface, "indices" | "positions">,
  rim: readonly number[],
  reach: number,
): (point: AutoMovieVector3Tuple) => IHumanLashAnchor {
  const { positions, indices }: typeof surface = surface;
  const low: AutoMovieVector3Tuple = [Infinity, Infinity, Infinity];
  const high: AutoMovieVector3Tuple = [-Infinity, -Infinity, -Infinity];
  for (const vertex of rim)
    for (let k: number = 0; k < 3; ++k) {
      low[k] = Math.min(low[k]!, positions[3 * vertex + k]! - reach);
      high[k] = Math.max(high[k]!, positions[3 * vertex + k]! + reach);
    }
  const near: number[] = [];
  const frame: Float64Array = new Float64Array(12);
  for (let offset: number = 0; offset < indices.length; offset += 3) {
    const [a, b, c]: number[] = [
      indices[offset]!,
      indices[offset + 1]!,
      indices[offset + 2]!,
    ];
    // A triangle without area has no frame to hold a shaft.
    if (
      !readHumanLashFrame(positions, { corners: [a!, b!, c!], weights: [1, 0, 0] }, frame)
    )
      continue;
    if ([0, 1, 2].every((k: number): boolean => {
      const [x, y, z]: number[] = [positions[3 * a! + k]!, positions[3 * b! + k]!, positions[3 * c! + k]!];
      return Math.max(x!, y!, z!) >= low[k]! && Math.min(x!, y!, z!) <= high[k]!;
    }))
      near.push(a!, b!, c!);
  }
  const weights: Float64Array = new Float64Array(3);
  return ([x, y, z]: AutoMovieVector3Tuple): IHumanLashAnchor => {
    let nearest: number = Infinity;
    let best: IHumanLashAnchor | undefined;
    for (let i: number = 0; i < near.length; i += 3) {
      const corners: [number, number, number] = [
        near[i]!,
        near[i + 1]!,
        near[i + 2]!,
      ];
      const [a, b, c]: number[] = [
        3 * corners[0],
        3 * corners[1],
        3 * corners[2],
      ];
      const distance: number = closestPointOnTriangle(
        x,
        y,
        z,
        positions[a!]!,
        positions[a! + 1]!,
        positions[a! + 2]!,
        positions[b!]!,
        positions[b! + 1]!,
        positions[b! + 2]!,
        positions[c!]!,
        positions[c! + 1]!,
        positions[c! + 2]!,
        weights,
      );
      if (distance >= nearest) continue;
      nearest = distance;
      const [wa, wb, wc]: number[] = [weights[0]!, weights[1]!, weights[2]!];
      best = {
        corners,
        weights: [wa!, wb!, wc!],
        point: [0, 1, 2].map((k: number): number =>
          wa! * positions[a! + k]! + wb! * positions[b! + k]! + wc! * positions[c! + k]!) as AutoMovieVector3Tuple,
      };
    }
    return best!;
  };
}
