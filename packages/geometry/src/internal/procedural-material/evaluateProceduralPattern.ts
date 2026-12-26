import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";
import { proceduralCells } from "./proceduralCells";
import { proceduralFractal } from "./proceduralFractal";
import { proceduralHash } from "./proceduralHash";
import { hypotBinary64, sinBinary64 } from "../binary64/binary64Operations";

/** Read a procedural pattern at a point measured in features. */
export function evaluateProceduralPattern(
  pattern: IAutoMovieProceduralPattern,
  seed: number,
  point: readonly [number, number, number],
): number {
  function read(node: IAutoMovieProceduralPattern): number {
    return evaluateProceduralPattern(node, seed, point);
  }
  switch (pattern.type) {
    case "constant":
      return pattern.value;
    case "coordinate":
      return (
        pattern.direction.x * point[0] +
        pattern.direction.y * point[1] +
        pattern.direction.z * point[2]
      );
    case "noise":
      return proceduralFractal(
        seed,
        pattern,
        read(pattern.at.x),
        read(pattern.at.y),
        read(pattern.at.z),
      );
    case "cells":
      return proceduralCells(
        seed,
        pattern.layer,
        read(pattern.at.x),
        read(pattern.at.y),
        read(pattern.at.z),
      )[pattern.nearest - 1]!;
    case "random":
      return (
        proceduralHash(
          seed,
          pattern.layer,
          Math.floor(read(pattern.at.x)),
          Math.floor(read(pattern.at.y)),
          Math.floor(read(pattern.at.z)),
        )[0] / 4294967296
      );
    case "sum":
      return pattern.of.reduce(
        (sum: number, node: IAutoMovieProceduralPattern): number =>
          sum + read(node),
        0,
      );
    case "product":
      return pattern.of.reduce(
        (product: number, node: IAutoMovieProceduralPattern): number =>
          product * read(node),
        1,
      );
    case "minimum":
      return Math.min(...pattern.of.map(read));
    case "maximum":
      return Math.max(...pattern.of.map(read));
    case "length":
      return pattern.of.reduce(
        (length: number, node: IAutoMovieProceduralPattern): number =>
          hypotBinary64(length, read(node)),
        0,
      );
    case "floor":
      return Math.floor(read(pattern.of));
    case "sine":
      return sinBinary64(read(pattern.of));
    case "ramp": {
      const x: number = read(pattern.of);
      return pattern.keys
        .slice(1)
        .reduce(
          (
            value: number,
            key: IAutoMovieProceduralPattern.IRampKey,
            index: number,
          ): number => {
            const from: IAutoMovieProceduralPattern.IRampKey =
              pattern.keys[index]!;
            return (
              value +
              (key.value - from.value) *
                clampUnitInterval((x - from.at) / (key.at - from.at))
            );
          },
          pattern.keys[0]!.value,
        );
    }
  }
}
