import type { AutoMovieSkinJoint, AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanBodyWeightSamples } from "./prepareHumanBodyWeightSamples";

test("preserves directional support at tied and coincident donors", (): void => {
  for (const halfGap of [0, 5e-10, 0.01]) {
    const read: ReturnType<typeof prepareHumanBodyWeightSamples> =
      prepareHumanBodyWeightSamples(
        [0, 0, -halfGap, 0, 0, halfGap],
        (row: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
          row.set(vertex === 0 ? "hips" : "spine", share);
        },
        (vertex: number, normal: AutoMovieVector3Tuple): number =>
          Math.max(0, vertex === 0 ? -normal[2] : normal[2]),
      );
    for (const z of [-1, 1, 0]) {
      const row: Map<AutoMovieSkinJoint, number> = new Map();
      read([0, 0, 0], row, [z === 0 ? 1 : 0, 0, z]);
      assert.equal(row.size, z === 0 ? 0 : 1);
      if (z !== 0)
        assert.ok(
          Math.abs((row.get(z < 0 ? "hips" : "spine") ?? 0) - 1) < 1e-12,
          `half-gap ${halfGap} m, normal Z ${z}, row ${JSON.stringify([...row])}`,
        );
    }
  }
});

test("uses Wendland C2 compact RBF weights without Shepard 1/d^2 terracing", (): void => {
  // Three collinear donors at x = 0, 1, 4 (R = 4 - x for x in (0, 1)) give
  // closed-form Wendland C2 weights psi_{3,1}(t) = (1 - t)^4 (4t + 1).
  const read: ReturnType<typeof prepareHumanBodyWeightSamples> =
    prepareHumanBodyWeightSamples(
      [0, 0, 0, 1, 0, 0, 4, 0, 0],
      (row: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
        const bone: AutoMovieSkinJoint =
          vertex === 0 ? "hips" : vertex === 1 ? "spine" : "chest";
        row.set(bone, share);
      },
      (): number => 1,
    );
  const wendland = (t: number): number => (1 - t) ** 4 * (4 * t + 1);
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  const x: number = 0.25;
  const r: number = 4 - x;
  read([x, 0, 0], row, [0, 0, 1]);
  const k0: number = wendland(x / r);
  const k1: number = wendland((1 - x) / r);
  assert.ok(Math.abs((row.get("hips") ?? 0) - k0 / (k0 + k1)) < 1e-12);
  assert.ok(Math.abs((row.get("spine") ?? 0) - k1 / (k0 + k1)) < 1e-12);
  assert.equal(row.get("chest"), undefined);

  // On a uniform linear ramp across 65 spaced donors (spacing h = 1),
  // modified Shepard concentrates slope to ~2/h at the midpoint between
  // adjacent donors, whereas Wendland C2 stays strictly near the true 1/h ramp.
  const count: number = 65;
  const positions: number[] = [];
  for (let i: number = 0; i < count; ++i) positions.push(i, 0, 0);
  const ramp: ReturnType<typeof prepareHumanBodyWeightSamples> =
    prepareHumanBodyWeightSamples(
      positions,
      (out: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
        const value: number = vertex / (count - 1);
        out.set("spine", (out.get("spine") ?? 0) + share * value);
        out.set("hips", (out.get("hips") ?? 0) + share * (1 - value));
      },
      (): number => 1,
    );
  const sampleAt = (coord: number): number => {
    const out: Map<AutoMovieSkinJoint, number> = new Map();
    ramp([coord, 0, 0], out, [0, 0, 1]);
    return out.get("spine") ?? 0;
  };
  const eps: number = 1e-3;
  const midSlope: number = (sampleAt(32.5 + eps) - sampleAt(32.5 - eps)) / (2 * eps);
  const trueSlope: number = 1 / (count - 1);
  assert.ok(
    Math.abs(midSlope / trueSlope - 1) < 0.05,
    `expected Wendland C2 ramp slope near 1.0x true slope, got ${(midSlope / trueSlope).toFixed(4)}x`,
  );
});

test("flat iterative quickselect k-d tree matches brute-force 33-nearest Wendland C2 weights within 1e-12", (): void => {
  const positions: number[] = [];
  const count: number = 125;
  for (let ix: number = 0; ix < 5; ++ix)
    for (let iy: number = 0; iy < 5; ++iy)
      for (let iz: number = 0; iz < 5; ++iz)
        positions.push(ix * 0.2, iy * 0.2, iz * 0.2);

  const bones: readonly AutoMovieSkinJoint[] = ["hips", "spine", "chest", "neck"];
  const affinity = (vertex: number, normal: AutoMovieVector3Tuple): number => {
    const dir: number = vertex % 2 === 0 ? 1 : 0.5;
    const dot: number = dir * normal[2];
    return dot > 0 ? dot * dot : 0;
  };
  const read: ReturnType<typeof prepareHumanBodyWeightSamples> =
    prepareHumanBodyWeightSamples(
      positions,
      (row: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
        const bone: AutoMovieSkinJoint = bones[vertex % bones.length]!;
        row.set(bone, (row.get(bone) ?? 0) + share);
      },
      affinity,
    );

  function bruteForce(
    point: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
  ): Map<AutoMovieSkinJoint, number> {
    const ranked: { vertex: number; d2: number }[] = [];
    for (let v: number = 0; v < count; ++v) {
      const dx: number = point[0] - positions[3 * v]!;
      const dy: number = point[1] - positions[3 * v + 1]!;
      const dz: number = point[2] - positions[3 * v + 2]!;
      ranked.push({ vertex: v, d2: dx * dx + dy * dy + dz * dz });
    }
    ranked.sort(
      (a: { vertex: number; d2: number }, b: { vertex: number; d2: number }): number =>
        a.d2 - b.d2 || a.vertex - b.vertex,
    );
    const radius: number = Math.sqrt(ranked[32]!.d2);
    const out: Map<AutoMovieSkinJoint, number> = new Map();
    let sum: number = 0;
    const wArr: number[] = new Array<number>(32);
    for (let i: number = 0; i < 32; ++i) {
      let w: number = affinity(ranked[i]!.vertex, normal);
      if (w > 0) {
        const ratio: number = Math.sqrt(ranked[i]!.d2) / radius;
        const comp: number = 1 - ratio;
        const comp2: number = comp * comp;
        w *= comp2 * comp2 * (4 * ratio + 1);
      }
      wArr[i] = w;
      sum += w;
    }
    if (sum > 0) {
      for (let i: number = 0; i < 32; ++i) {
        if (wArr[i]! <= 0) continue;
        const bone: AutoMovieSkinJoint = bones[ranked[i]!.vertex % bones.length]!;
        out.set(bone, (out.get(bone) ?? 0) + wArr[i]! / sum);
      }
    }
    return out;
  }

  const probes: readonly AutoMovieVector3Tuple[] = [
    [0.31, 0.47, 0.53],
    [0.4, 0.4, 0.4001],
    [0.12, 0.78, 0.29],
    [0.65, 0.15, 0.71],
  ];
  const normal: AutoMovieVector3Tuple = [0, 0, 1];
  for (const probe of probes) {
    const actual: Map<AutoMovieSkinJoint, number> = new Map();
    read(probe, actual, normal);
    const expected: Map<AutoMovieSkinJoint, number> = bruteForce(probe, normal);
    for (const bone of bones) {
      assert.ok(
        Math.abs((actual.get(bone) ?? 0) - (expected.get(bone) ?? 0)) <= 1e-12,
        `mismatch on ${bone} at ${JSON.stringify(probe)}`,
      );
    }
  }
});

test("reads donor positions only while preparing and weighs 32 donors per sample however far the cloud grows", (): void => {
  const bones: readonly AutoMovieSkinJoint[] = ["hips", "spine", "chest", "neck"];
  /** Coordinates behind a reader that counts every indexed read. */
  function counted(values: number[]): { positions: ArrayLike<number>; reads: () => number } {
    let reads: number = 0;
    const positions: { length: number; [index: number]: number } = { length: values.length };
    for (let i: number = 0; i < values.length; ++i)
      Object.defineProperty(positions, i, {
        get: (): number => {
          ++reads;
          return values[i]!;
        },
      });
    return { positions, reads: (): number => reads };
  }
  /** A reader with its affinity and accumulation calls counted. */
  function prepare(values: number[]): {
    read: (point: AutoMovieVector3Tuple) => Map<AutoMovieSkinJoint, number>;
    reads: () => number;
    calls: { affinity: number; add: number };
  } {
    const { positions, reads } = counted(values);
    const calls: { affinity: number; add: number } = { affinity: 0, add: 0 };
    const sample: ReturnType<typeof prepareHumanBodyWeightSamples> =
      prepareHumanBodyWeightSamples(
        positions,
        (row: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
          ++calls.add;
          const bone: AutoMovieSkinJoint = bones[vertex % bones.length]!;
          row.set(bone, (row.get(bone) ?? 0) + share);
        },
        (): number => {
          ++calls.affinity;
          return 1;
        },
      );
    return {
      read: (point: AutoMovieVector3Tuple): Map<AutoMovieSkinJoint, number> => {
        const row: Map<AutoMovieSkinJoint, number> = new Map();
        sample(point, row, [0, 0, 1]);
        return row;
      },
      reads,
      calls,
    };
  }
  // 64 distinct donors in a unit cell, then the same donors with 448 more
  // at least 50 units away. The 33 nearest of every probe stay in the cell.
  const near: number[] = [];
  for (let i: number = 0; i < 64; ++i)
    near.push(
      (i % 4) * 0.25 + 0.0013 * i,
      (Math.floor(i / 4) % 4) * 0.25 + 0.0007 * i,
      Math.floor(i / 16) * 0.25 + 0.0003 * i,
    );
  const far: number[] = [...near];
  for (let i: number = 0; i < 448; ++i)
    far.push(50 + (i % 8), 50 + (Math.floor(i / 8) % 8), 50 + Math.floor(i / 64));
  const probes: readonly AutoMovieVector3Tuple[] = [
    [0.31, 0.47, 0.53],
    [0.12, 0.78, 0.29],
    [0.65, 0.15, 0.71],
  ];
  const small: ReturnType<typeof prepare> = prepare(near);
  const large: ReturnType<typeof prepare> = prepare(far);
  assert.ok(small.reads() > 0 && large.reads() > small.reads());
  const prepared: [number, number] = [small.reads(), large.reads()];
  const expected: Map<AutoMovieSkinJoint, number>[] = probes.map(small.read);
  const order: number[] = [0, 1, 2, 2, 1, 0, 1, 0, 2];
  for (const k of order) {
    const before: [number, number] = [small.calls.affinity, large.calls.affinity];
    const adds: [number, number] = [small.calls.add, large.calls.add];
    const rows: Map<AutoMovieSkinJoint, number>[] = [
      small.read(probes[k]!),
      large.read(probes[k]!),
    ];
    // The 33rd nearest donor sets the support radius and weighs nothing.
    assert.equal(small.calls.affinity - before[0], 32);
    assert.equal(large.calls.affinity - before[1], 32);
    assert.equal(small.calls.add - adds[0], 32);
    assert.equal(large.calls.add - adds[1], 32);
    for (const row of rows)
      for (const bone of bones)
        assert.ok(
          Math.abs((row.get(bone) ?? 0) - (expected[k]!.get(bone) ?? 0)) <= 1e-15,
          `probe ${k}, ${bone}`,
        );
  }
  assert.deepEqual([small.reads(), large.reads()], prepared);

  // The tree keeps its own copy. Moving a donor after preparation changes
  // nothing, while a reader prepared on the moved donor sees it.
  const nearest: number = 5;
  const moved: number[] = [...near];
  moved[3 * nearest] = probes[0]![0];
  moved[3 * nearest + 1] = probes[0]![1];
  moved[3 * nearest + 2] = probes[0]![2] + 1e-3;
  near.splice(0, near.length, ...moved);
  const kept: Map<AutoMovieSkinJoint, number> = small.read(probes[0]!);
  const fresh: Map<AutoMovieSkinJoint, number> = prepare(moved).read(probes[0]!);
  assert.equal(small.reads(), prepared[0]);
  for (const bone of bones)
    assert.ok(Math.abs((kept.get(bone) ?? 0) - (expected[0]!.get(bone) ?? 0)) <= 1e-15);
  const bone: AutoMovieSkinJoint = bones[nearest % bones.length]!;
  assert.ok(Math.abs((fresh.get(bone) ?? 0) - (expected[0]!.get(bone) ?? 0)) > 1e-3);
});

test("bucketed leaf k-d tree matches brute-force across count boundaries below, at and above LEAF_LIMIT=8", (): void => {
  const bones: readonly AutoMovieSkinJoint[] = ["hips", "spine", "chest", "neck"];
  const normal: AutoMovieVector3Tuple = [0, 0, 1];
  for (const count of [0, 1, 5, 8, 9, 16, 40]) {
    const positions: number[] = [];
    for (let i: number = 0; i < count; ++i) {
      // Deterministic non-collinear cloud including exact coordinate ties.
      positions.push((i % 4) * 0.15, Math.floor(i / 4) * 0.12, (i % 3) * 0.05);
    }
    const read: ReturnType<typeof prepareHumanBodyWeightSamples> =
      prepareHumanBodyWeightSamples(
        positions,
        (row: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
          const bone: AutoMovieSkinJoint = bones[vertex % bones.length]!;
          row.set(bone, (row.get(bone) ?? 0) + share);
        },
        (): number => 1,
      );
    const probe: AutoMovieVector3Tuple = [0.22, 0.31, 0.04];
    const actual: Map<AutoMovieSkinJoint, number> = new Map();
    read(probe, actual, normal);
    if (count === 0) {
      assert.equal(actual.size, 0);
      continue;
    }
    const ranked: { vertex: number; d2: number }[] = [];
    for (let v: number = 0; v < count; ++v) {
      const dx: number = probe[0] - positions[3 * v]!;
      const dy: number = probe[1] - positions[3 * v + 1]!;
      const dz: number = probe[2] - positions[3 * v + 2]!;
      ranked.push({ vertex: v, d2: dx * dx + dy * dy + dz * dz });
    }
    ranked.sort(
      (a: { vertex: number; d2: number }, b: { vertex: number; d2: number }): number =>
        a.d2 - b.d2 || a.vertex - b.vertex,
    );
    const limit: number = Math.min(32, count - 1);
    const uniform: boolean =
      ranked[0]!.d2 <= 1e-18 || ranked[0]!.d2 === ranked[limit]!.d2;
    const used: number = uniform ? limit + 1 : limit;
    const radius: number = uniform ? 0 : Math.sqrt(ranked[limit]!.d2);
    const weights: number[] = new Array<number>(used);
    let sum: number = 0;
    for (let i: number = 0; i < used; ++i) {
      let w: number = 1;
      if (!uniform) {
        const ratio: number = Math.sqrt(ranked[i]!.d2) / radius;
        const c: number = 1 - ratio;
        const c2: number = c * c;
        w = c2 * c2 * (4 * ratio + 1);
      }
      weights[i] = w;
      sum += w;
    }
    const expected: Map<AutoMovieSkinJoint, number> = new Map();
    for (let i: number = 0; i < used; ++i) {
      const bone: AutoMovieSkinJoint = bones[ranked[i]!.vertex % bones.length]!;
      expected.set(bone, (expected.get(bone) ?? 0) + weights[i]! / sum);
    }
    for (const bone of bones) {
      assert.ok(
        Math.abs((actual.get(bone) ?? 0) - (expected.get(bone) ?? 0)) <= 1e-12,
        `count=${count} bone=${bone}: got ${actual.get(bone)} vs ${expected.get(bone)}`,
      );
    }
  }
});
