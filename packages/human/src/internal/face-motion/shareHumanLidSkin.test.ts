import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import type { IHumanFaceStations } from "./IHumanFaceStations";
import { shareHumanLidSkin } from "./shareHumanLidSkin";

describe("shareHumanLidSkin", (): void => {
  const stations: IHumanFaceStations = createHumanSkinTubeFace().faceLandmarks;
  const degrees: readonly number[] = [5, 27, 60, -10, -36, -60];

  /** The shares of skin 13 millimetres from the centre of a globe at some angles above it. */
  function read(side: 1 | -1): ReturnType<typeof shareHumanLidSkin> {
    const [x, y, z] = stations.globe;
    const positions: number[] = degrees.flatMap((angle: number): number[] => {
      const turn: number = angle * Math.PI / 180;
      return [(x + 13 * AutoMovieGeometryMath.cos(turn)) / 1000, (y + 13 * AutoMovieGeometryMath.sin(turn)) / 1000, side * z / 1000];
    });
    positions.push(x / 1000, y / 1000, 0);
    const count: number = degrees.length + 1;
    let reads: number = 0;
    const shares = shareHumanLidSkin({
      vertices: Int32Array.from({ length: count }, (_, i) => i),
      head: new Float64Array(count).fill(1),
      lips: new Int8Array(count),
      lining: [],
      lipSides: new Int8Array(count),
    }, new Proxy(positions, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    }), stations);
    assert.equal(reads, 3 * degrees.length + 1);
    assert.equal(shares.upper[degrees.length], 0);
    assert.equal(shares.lower[degrees.length], 0);
    return shares;
  }

  const right = read(1);

  test("gives the edge of each lid wholly to it and nothing beyond the brow and the cheek", (): void => {
    const { upper, lower } = right;
    [1, 0.5, 0, 0, 0, 0].forEach((share: number, n: number): void => {
      assert.ok(Math.abs(upper[n]! - share) < 1e-9, `upper at ${degrees[n]} degrees`);
    });
    [0, 0, 0, 1, 0.5, 0].forEach((share: number, n: number): void => {
      assert.ok(Math.abs(lower[n]! - share) < 1e-9, `lower at ${degrees[n]} degrees`);
    });
  });

  test("reads both eyes alike", (): void => {
    assert.deepEqual(read(-1), right);
  });
});
