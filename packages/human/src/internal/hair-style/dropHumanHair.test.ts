import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairBody } from "./IHumanHairBody";
import { dropHumanHair } from "./dropHumanHair";
import { prepareHumanHairBody } from "./prepareHumanHairBody";

test("only a fall within reach of the shoulders builds the body maps", (): void => {
  for (const faces of [8, 16]) {
    let reads: number = 0;
    let probes: number = 0;
    const indices: number[] = Array.from({ length: 3 * faces }, (_, i) => i % 3);
    const surface: IHumanHairBody = prepareHumanHairBody({
      bodyMesh: {
        positions: [-0.04, TOP, 0, 0.04, TOP, 0, 0, TOP - 0.01, 0],
        indices: new Proxy(indices, {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(target, key);
          },
        }),
        skin: null, normals: null, uvs: null,
      },
    }, [0, 0, 0], TOP - 0.03);
    const watched: IHumanHairShell = {
      ...shell,
      radius(): number { ++probes; return 0.05; },
    };
    function fall(y: number): Float64Array {
      const path: Float64Array = new Float64Array(3 * faces);
      path.set([0.1, y, 0, 0.1, y - 0.002, 0]);
      dropHumanHair(path, 2, 0.002, Float64Array.of(0, -1, 0), watched, surface, 0, 0, 0);
      return path;
    }
    const short: Float64Array = fall(0);
    assert.ok(short[short.length - 2]! < -0.002);
    assert.ok(probes > 0);
    assert.equal(reads, 0);
    probes = 0;
    const low: Float64Array = fall(-0.2);
    assert.equal(probes, 0);
    assert.ok(reads > 0 && reads <= indices.length);
    reads = 0;
    assert.deepEqual(fall(-0.2), low);
    assert.equal(reads, 0);
    assert.equal(surface.side(-0.01, 0), -1);
    const point: Float64Array = Float64Array.of(0, TOP, 0);
    assert.ok(surface.clear(point, 0, 0, 1));
    assert.equal(point[1], TOP + 0.008);
  }
});

/** A head that is out of the way. */
const shell: IHumanHairShell = { base: -0.13, radius: (): number => 0.05, clear: (): void => {} };

/** A shoulder with square edges, 12 cm deep, whose top lies 18 cm under the middle of the head. */
const TOP: number = -0.18;
const EDGE: number = 0.06;
const body: IHumanHairBody = {
  roof: TOP,
  side: (x: number): 1 | -1 => x >= 0 ? 1 : -1,
  clear(points: Float64Array, at: number, margin: number, side: number): boolean {
    if (points[at + 1]! >= TOP + margin || Math.abs(points[at]!) >= EDGE + margin) return false;
    if (TOP + margin - points[at + 1]! < 0.02) points[at + 1] = TOP + margin;
    else points[at] = side * (EDGE + margin);
    return true;
  },
};

test("hair that lands on a shoulder goes over it without a corner", (): void => {
  const count: number = 60;
  const step: number = 0.005;
  const margin: number = 0.003;
  for (const x of [-0.05, -0.03, -0.01, 0.01, 0.03, 0.05]) {
    const path: Float64Array = new Float64Array(3 * count);
    for (let k: number = 0; k < 2; ++k) path.set([x, -0.09 - k * step, 0.08], 3 * k);
    const side: number = dropHumanHair(path, 2, step, Float64Array.of(0, -1, 0), shell, body, margin, 0, 0);
    assert.equal(side, Math.sign(x));
    const way = (from: number, to: number): number[] =>
      [0, 1, 2].map((axis: number): number => path[3 * to + axis]! - path[3 * from + axis]!);
    for (let k: number = 1; k < count; ++k) {
      assert.ok(Math.abs(Math.sqrt(way(k - 1, k).reduce((sum, value) => sum + value * value, 0)) - step) < 1e-9, `${x} keeps its length at ${k}`);
      const inside: number = Math.min(TOP - path[3 * k + 1]!, EDGE - Math.abs(path[3 * k]!));
      assert.ok(inside < 0, `${x} goes ${inside} into the shoulder at ${k}`);
    }
    // It hangs before the shoulder at its end.
    assert.ok(path[3 * count - 2]! < TOP - 0.05 && side * path[3 * count - 3]! > EDGE, `${x} ends at ${path.slice(-3)}`);
    for (let k: number = 2; k < count - 2; ++k) {
      const [before, after]: number[][] = [way(k - 2, k), way(k, k + 2)];
      const turn: number = AutoMovieGeometryMath.acos(Math.min(1, before!.reduce(
        (sum: number, value: number, axis: number): number => sum + value * after![axis]!, 0,
      ) / AutoMovieGeometryMath.hypot(before![0]!, before![1]!, before![2]!) / AutoMovieGeometryMath.hypot(after![0]!, after![1]!, after![2]!))) * 180 / Math.PI;
      assert.ok(turn < 45, `${x} turns by ${turn} within a centimetre at ${k}`);
    }
  }
});

test("600 mm hair clears the shoulders and hangs close to the torso without jutting out", (): void => {
  const step: number = 0.01;
  const count: number = 61;
  const margin: number = 0.003;
  for (const x of [-0.04, 0.04]) {
    const path: Float64Array = new Float64Array(3 * count);
    for (let k: number = 0; k < 2; ++k) path.set([x, -0.09 - k * step, 0.08], 3 * k);
    const side: number = dropHumanHair(path, 2, step, Float64Array.of(0, -1, 0), shell, body, margin, 0, 0);
    assert.equal(side, Math.sign(x));
    let furthest: number = 0;
    for (let k: number = 1; k < count; ++k) {
      const px: number = path[3 * k]!;
      const py: number = path[3 * k + 1]!;
      const inside: number = Math.min(TOP - py, EDGE - Math.abs(px));
      assert.ok(inside < 0, `${x} enters the shoulder by ${inside} at ${k}`);
      if (py < TOP - 0.05) furthest = Math.max(furthest, side * px - (EDGE + margin));
    }
    // Below the shoulder ridge, gravity pulls the curtain straight down close to the body wall
    // rather than kicking it outward into a pointed plate.
    assert.ok(path[3 * count - 2]! < TOP - 0.4, `${x} hangs down to ${path[3 * count - 2]}`);
    assert.ok(furthest < 0.03, `${x} juts ${(1000 * furthest).toFixed(1)} mm off the torso wall`);
  }
});

test("a settled fall stops projecting once the entire step repeats exactly", (): void => {
  for (const count of [16, 32]) {
    const step: number = 1 / 256;
    const path: Float64Array = new Float64Array(3 * count);
    path.set([0.125, 0, 0, 0.125, -step, 0]);
    let clears: number = 0;
    const free: IHumanHairShell = {
      ...shell,
      clear(): void { ++clears; },
    };
    assert.equal(dropHumanHair(
      path, 2, step, Float64Array.of(0, -1, 0), free, body, 0, 0, 0,
    ), 0);
    for (let k: number = 1; k < count; ++k)
      assert.deepEqual(path.slice(3 * k, 3 * k + 3), Float64Array.of(0.125, -k * step, 0));
    // One projection and the independent clearance check for each new point.
    assert.ok(clears <= 2 * (count - 2));
  }
});
