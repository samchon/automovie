import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { hypotBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { ProceduralPoint } from "./ProceduralPoint";
import type { ProceduralProjection } from "./ProceduralProjection";
import type { ProceduralSeed } from "./ProceduralSeed";
import { exactProceduralProjection } from "./exactProceduralProjection";
import { permutePcg3d } from "./permutePcg3d";
import { proceduralCells } from "./proceduralCells";
import { proceduralFractal } from "./proceduralFractal";
import { proceduralKey } from "./proceduralKey";
import { proceduralRamp } from "./proceduralRamp";
import { readProceduralCellRank } from "./readProceduralCellRank";

const LEAST_NORMAL: number = powerOfTwo(-1022);

/** Read an admitted field, converting metres to features at first use. */
export function evaluateProceduralPattern(
  root: IAutoMovieProceduralPattern,
  seed: ProceduralSeed,
  point: ProceduralPoint,
  scale: number = 1,
): number {
  // Nodes can have several parents. Only evaluate branches actually reached.
  // Serialization can separate identical nodes. Numeric keys denote sine
  // arguments, and the two lists hold lattice reads at this fixed seed. A
  // pattern has few lattice nodes, so comparing them costs less than keying.
  let values: Map<IAutoMovieProceduralPattern | number, number> | undefined;
  let fractals: IFractalSite[] | undefined;
  let cells: ICellSite[] | undefined;
  let metres: readonly [number, number, number] | undefined;
  let position: readonly [number, number, number] | ProceduralProjection | undefined;
  let exact: ProceduralProjection | undefined;
  return evaluate(root);

  function read(pattern: IAutoMovieProceduralPattern): number {
    if (pattern.type === "constant") return pattern.value;
    values ??= new Map();
    const held: number | undefined = values.get(pattern);
    if (held !== undefined) return held;
    const value: number = evaluate(pattern);
    values.set(pattern, value);
    return value;
  }

  function evaluate(pattern: IAutoMovieProceduralPattern): number {
    switch (pattern.type) {
      case "constant":
        return pattern.value;
      case "coordinate": {
        if (position === undefined) {
          const p: readonly [number, number, number] | ProceduralProjection =
            typeof point === "function" ? point() : point;
          if (typeof p === "function") position = p;
          else {
            metres = p;
            position = scale === 1 ? p : [p[0] / scale, p[1] / scale, p[2] / scale];
            // A range loss before projection can even contaminate axes
            // perpendicular to the one that overflowed.
            if (scale !== 1)
              for (let i: number = 0; i < 3; ++i)
                if (
                  overflowsBinary64(position[i]!) ||
                  (p[i] !== 0 && Math.abs(position[i]!) < LEAST_NORMAL)
                ) {
                  position = exactProceduralProjection(p, scale);
                  break;
                }
          }
        }
        if (typeof position === "function") return position(pattern.direction);
        const x: number = pattern.direction.x * position[0];
        const y: number = pattern.direction.y * position[1];
        const z: number = pattern.direction.z * position[2];
        // Opposite products can cancel to a representable projection.
        if (!overflowsBinary64(x) && !overflowsBinary64(y) && !overflowsBinary64(z)) {
          const xy: number = x + y;
          if (!overflowsBinary64(xy)) return xy + z;
        }
        exact ??= exactProceduralProjection(metres!, scale);
        return exact(pattern.direction);
      }
      case "noise": {
        const x: number = read(pattern.at.x);
        const y: number = read(pattern.at.y);
        const z: number = read(pattern.at.z);
        if (pattern === root) return proceduralFractal(seed, pattern, x, y, z);
        if (fractals === undefined) fractals = [];
        else
          for (const site of fractals)
            // Both signs of zero lie on the same lattice vertex.
            if (
              site.x === x &&
              site.y === y &&
              site.z === z &&
              site.fractal.layer === pattern.layer &&
              site.fractal.octaves === pattern.octaves &&
              site.fractal.gain === pattern.gain &&
              site.fractal.lacunarity === pattern.lacunarity
            )
              return site.value;
        const value: number = proceduralFractal(seed, pattern, x, y, z);
        fractals.push({ fractal: pattern, x, y, z, value });
        return value;
      }
      case "cells": {
        const x: number = read(pattern.at.x);
        const y: number = read(pattern.at.y);
        const z: number = read(pattern.at.z);
        if (pattern === root)
          return readProceduralCellRank(seed, pattern.layer, x, y, z, pattern.nearest);
        // Distinct nodes can ask for opposite ranks at the same site.
        // Both signs of zero have the same lattice word and unsigned distance.
        const { layer, nearest }: IAutoMovieProceduralPattern.ICells = pattern;
        const held: ICellSite | undefined = cells?.find(
          (site: ICellSite): boolean =>
            site.x === x &&
            site.y === y &&
            site.z === z &&
            site.layer === layer &&
            nearest <= site.ranks.length,
        );
        if (held !== undefined) return held.ranks[nearest - 1]!;
        // The second rank finds the first on its way. The first alone prunes
        // more cells, so it does not ask for the second.
        const ranks: readonly number[] =
          nearest === 1
            ? [readProceduralCellRank(seed, layer, x, y, z, 1)]
            : proceduralCells(seed, layer, x, y, z);
        cells ??= [];
        cells.push({ layer, x, y, z, ranks });
        return ranks[nearest - 1]!;
      }
      case "random": {
        const i: number = Math.floor(read(pattern.at.x)) >>> 0;
        const j: number = Math.floor(read(pattern.at.y)) >>> 0;
        const k: number = Math.floor(read(pattern.at.z)) >>> 0;
        const key: readonly [number, number, number] =
          typeof seed === "number"
            ? proceduralKey(seed, pattern.layer)
            : seed(pattern.layer);
        // One draw costs no more than finding an equal one.
        return permutePcg3d(i ^ key[0], j ^ key[1], k ^ key[2]) / 4294967296;
      }
      case "sum": {
        let total: number = 0;
        for (let i: number = 0; i < pattern.of.length; ++i)
          total += read(pattern.of[i]!);
        return total;
      }
      case "product": {
        let value: number = 1;
        for (let i: number = 0; i < pattern.of.length; ++i) {
          value *= read(pattern.of[i]!);
          if (value === 0) break;
        }
        return value;
      }
      case "minimum": {
        let best: number = Infinity;
        for (let i: number = 0; i < pattern.of.length; ++i)
          best = Math.min(best, read(pattern.of[i]!));
        return best;
      }
      case "maximum": {
        let best: number = -Infinity;
        for (let i: number = 0; i < pattern.of.length; ++i)
          best = Math.max(best, read(pattern.of[i]!));
        return best;
      }
      case "length": {
        let length: number = Math.abs(read(pattern.of[0]!));
        for (let i: number = 1; i < pattern.of.length; ++i)
          length = hypotBinary64(length, read(pattern.of[i]!));
        return length;
      }
      case "floor":
        return Math.floor(read(pattern.of));
      case "sine": {
        const angle: number = read(pattern.of);
        if (angle === 0) return angle;
        if (pattern === root) return sinBinary64(angle);
        const held: number | undefined = values!.get(angle);
        if (held !== undefined) return held;
        const sine: number = sinBinary64(angle);
        values!.set(angle, sine);
        return sine;
      }
      case "ramp":
        return pattern.keys.length === 1
          ? pattern.keys[0]!.value
          : proceduralRamp(pattern.keys, read(pattern.of));
    }
  }
}

/** One noise value already read at this point. */
interface IFractalSite {
  readonly fractal: IAutoMovieProceduralPattern.IFractal;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly value: number;
}

/** The cell distances already read at one place, nearest first. */
interface ICellSite {
  readonly layer: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly ranks: readonly number[];
}
