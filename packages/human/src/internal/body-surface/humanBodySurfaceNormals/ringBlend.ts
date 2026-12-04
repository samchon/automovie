import type { IAutoMovieHumanBodyCalibration, IAutoMovieLoftChain } from "@automovie/interface";

import { BLEND } from "./BLEND";
import { PASSES } from "./PASSES";
import { FOLD } from "./FOLD";

export function ringBlend(
  calibration: IAutoMovieHumanBodyCalibration,
  coordinates: readonly number[],
  indices: readonly number[],
  normals: number[],
): number[] {
  // Event ring stations of every chain, by calibration index.
  const index: Map<string, number> = new Map(
    calibration.chains.map(
      (c: IAutoMovieLoftChain, i: number): [string, number] => [c.name, i],
    ),
  );
  const rings: number[][] = calibration.chains.map((): number[] => []);
  for (const event of calibration.events) {
    const parent: IAutoMovieLoftChain =
      calibration.chains[index.get(event.parent)!]!;
    rings[index.get(event.parent)!]!.push(
      event.direction === "down"
        ? parent.layers[0]!.y
        : parent.layers[parent.layers.length - 1]!.y,
    );
    for (const split of event.splits) {
      const child: IAutoMovieLoftChain =
        calibration.chains[index.get(split.child)!]!;
      rings[index.get(split.child)!]!.push(
        event.direction === "down"
          ? child.layers[child.layers.length - 1]!.y
          : child.layers[0]!.y,
      );
    }
  }

  // Blend weight of each vertex: full at a ring, none at the band's edge.
  const count: number = normals.length / 3;
  const weight: number[] = new Array<number>(count).fill(0);
  for (let v: number = 0; v < count && 3 * v + 2 < coordinates.length; v++) {
    const chain: number = coordinates[3 * v]!;
    const s: number = coordinates[3 * v + 1]!;
    if (chain === Infinity || s === Infinity) continue;
    let d: number = Infinity;
    for (const r of rings[chain]!) d = Math.min(d, Math.abs(s - r));
    if (d >= BLEND) continue;
    const x: number = d / BLEND;
    weight[v] = 1 - x * x * (3 - 2 * x);
  }

  // Neighbours of the blended vertices.
  const neighbours: Map<number, Set<number>> = new Map();
  for (let t: number = 0; t < indices.length; t += 3)
    for (let e: number = 0; e < 3; e++) {
      const a: number = indices[t + e]!;
      const b: number = indices[t + ((e + 1) % 3)]!;
      if (weight[a]! > 0) {
        let set: Set<number> | undefined = neighbours.get(a);
        if (set === undefined) neighbours.set(a, (set = new Set()));
        set.add(b);
      }
      if (weight[b]! > 0) {
        let set: Set<number> | undefined = neighbours.get(b);
        if (set === undefined) neighbours.set(b, (set = new Set()));
        set.add(a);
      }
    }

  const cosine: number = Math.cos((FOLD * Math.PI) / 180);
  // Each pass reads the last pass's normals and writes only the blended
  // vertices, so their new values are kept aside and written after it.
  const current: number[] = [...normals];
  const changed: number[] = [];
  const values: number[] = [];
  for (let pass: number = 0; pass < PASSES; pass++) {
    changed.length = 0;
    values.length = 0;
    for (const [v, set] of neighbours) {
      const n: [number, number, number] = [
        current[3 * v]!,
        current[3 * v + 1]!,
        current[3 * v + 2]!,
      ];
      const sum: [number, number, number] = [0, 0, 0];
      let k: number = 0;
      for (const u of set) {
        const m: [number, number, number] = [
          current[3 * u]!,
          current[3 * u + 1]!,
          current[3 * u + 2]!,
        ];
        if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < cosine) continue;
        for (let i: number = 0; i < 3; i++) sum[i]! += m[i]!;
        k++;
      }
      if (k === 0) continue;
      const w: number = weight[v]!;
      const b: number[] = [0, 1, 2].map(
        (i: number): number => n[i]! + w * (sum[i]! / k - n[i]!),
      );
      const length: number = Math.hypot(b[0]!, b[1]!, b[2]!);
      if (length <= 1e-12) continue;
      changed.push(v);
      for (let i: number = 0; i < 3; i++) values.push(b[i]! / length);
    }
    changed.forEach((v: number, j: number): void => {
      for (let i: number = 0; i < 3; i++)
        current[3 * v + i] = values[3 * j + i]!;
    });
  }
  return current;
}
