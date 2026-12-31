import type { IAutoMovieRigSolid, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySurfaceMarks } from "../../space/AutoMovieGeometrySurfaceMarks";

/** A floor of 2 m by 2 m that faces up. */
const FLOOR = {
  positions: [-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1],
  normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
  indices: [0, 1, 2, 0, 2, 3],
};

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

/** The place and the depth of every corner of a pressed floor at one second. */
function cornersAt(
  { middles, moved, read }: AutoMovieGeometrySurfaceMarks.IPrepared,
  second: number,
): readonly { readonly x: number; readonly z: number; readonly depth: number }[] {
  const at: number[] = [...FLOOR.positions];
  for (let i: number = 0; i < middles.length; i += 2)
    for (const axis of [0, 1, 2])
      at.push((at[3 * middles[i]! + axis]! + at[3 * middles[i + 1]! + axis]!) / 2);
  const depths: number[] = new Array<number>(at.length / 3).fill(0);
  for (const [slot, depth] of read(second).entries()) depths[moved[slot]!] = depth;
  return depths.map((depth, corner) => ({ x: at[3 * corner]!, z: at[3 * corner + 2]!, depth }));
}

test("a sheet and a rod that rest leave a dent along their whole length however thin they are", () => {
  const base = { id: "thin", material: "steel" } as const;
  const sheet: IAutoMovieRigSolid = {
    ...base, kind: "box", halfExtents: { x: 0.3, y: 0.05, z: 0.0025 },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT },
  };
  // The axis of the rod is laid along x.
  const rod: IAutoMovieRigSolid = {
    ...base, kind: "capsule", radius: 0.0025, halfLength: 0.3,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 } },
  };
  const angle: number = Math.PI / 9;
  // The sheet stands 20 mm deep all over its width. The rod is 2 mm deep in its middle and less beside it.
  for (const [solid, y, least] of [[sheet, 0.03, 0.02 - 1e-6], [rod, 0.0005, 1e-6]] as const) {
    const place: IAutoMovieRigidTransform = {
      position: { x: 0.011, y, z: 0.0337 },
      rotation: { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) },
    };
    const made = AutoMovieGeometrySurfaceMarks.prepare({
      ...FLOOR, seconds: [0], greatest: 0.1, keeps: 1, presses: [{ solid, places: [place] }],
    });
    assert.ok(made.success);
    const pressed = cornersAt(made.value, 0).filter(({ depth }) => depth >= least);
    for (let step: number = -29; step <= 29; ++step) {
      const x: number = 0.011 + 0.01 * step * Math.cos(angle);
      const z: number = 0.0337 - 0.01 * step * Math.sin(angle);
      assert.ok(pressed.some((corner) => Math.hypot(corner.x - x, corner.z - z) <= 0.0025), `${solid.kind} at ${step}`);
    }
  }
});

test("a sheet that lies in the surface is divided for its other widths alone", () => {
  const lying = (half: number): Uint32Array => {
    const made = AutoMovieGeometrySurfaceMarks.prepare({
      ...FLOOR, seconds: [0], greatest: 0.1, keeps: 1,
      presses: [{
        solid: {
          id: "plate", material: "steel", kind: "box", halfExtents: { x: 0.3, y: half, z: 0.3 },
          transform: { position: { x: 0, y: half, z: 0 }, rotation: UPRIGHT },
        },
        places: [{ position: { x: 0, y: -0.002, z: 0 }, rotation: UPRIGHT }],
      }],
    });
    assert.ok(made.success);
    return made.value.indices;
  };
  // 5 mm would need finer edges across the surface, and 30 mm would not.
  assert.deepEqual(lying(0.0025), lying(0.015));
});

test("the dents of a sheet that moves across its thin side join in a track", () => {
  const solid: IAutoMovieRigSolid = {
    id: "sheet", material: "steel", kind: "box", halfExtents: { x: 0.3, y: 0.05, z: 0.003 },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT },
  };
  const at = (z: number): IAutoMovieRigidTransform => ({ position: { x: 0, y: 0.03, z }, rotation: UPRIGHT });
  const parts: number = AutoMovieGeometrySurfaceMarks.preparePassingParts(solid)(at(-0.05), at(0.05), null);
  const seconds: readonly number[] = Array.from({ length: parts + 1 }, (_, row) => row);
  const made = AutoMovieGeometrySurfaceMarks.prepare({
    ...FLOOR, seconds, greatest: 0.1, keeps: 1,
    presses: [{ solid, places: seconds.map((row) => at(-0.05 + (0.1 * row) / parts)) }],
  });
  assert.ok(made.success);
  const swept = cornersAt(made.value, parts).filter(({ x, z }) => Math.abs(x) < 0.299 && Math.abs(z) < 0.0525);
  assert.ok(swept.length > 1000);
  assert.ok(swept.every(({ depth }) => Math.abs(depth - 0.02) < 1e-6));
});

test("a solid that rests is asked in its first row alone", () => {
  /** How often the place of the ball is read, which each line from a corner does once. */
  const ask = (rows: number, rests: boolean): number => {
    let reads: number = 0;
    const placeAt = (y: number) => ({
      get position() { ++reads; return { x: 0, y, z: 0 }; },
      rotation: UPRIGHT,
    });
    const rest = placeAt(0.09);
    const seconds: readonly number[] = Array.from({ length: rows }, (_, row) => row);
    const made = AutoMovieGeometrySurfaceMarks.prepare({
      ...FLOOR, seconds, greatest: 0.05, keeps: 1,
      presses: [{
        solid: { id: "ball", material: "steel", kind: "sphere", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT } },
        // One that sinks by next to nothing is another place in every row.
        places: seconds.map((row) => (rests ? rest : placeAt(0.09 - row * 1e-12))),
      }],
    });
    assert.ok(made.success);
    assert.ok(Math.max(...made.value.read(rows - 1)) > 0.009);
    return reads;
  };
  const once: number = ask(4, true);
  // Three numbers give the box around the ball, and many corners lie under it.
  assert.ok(once > 100, `${once}`);
  assert.equal(ask(8, true), once);
  assert.ok(ask(8, false) >= 7 * once);
});

test("many balls leave the dents that a search through all of them gives, each on edges of its own size", () => {
  const radius: number = 0.04;
  const height: number = 0.03;
  const places: readonly { readonly x: number; readonly z: number }[] = Array.from({ length: 64 }, (_, one) => ({
    x: -0.71 + 0.2 * (one % 8), z: -0.69 + 0.2 * Math.floor(one / 8),
  }));
  const made = AutoMovieGeometrySurfaceMarks.prepare({
    ...FLOOR, seconds: [0], greatest: 0.1, keeps: 1,
    presses: places.map(({ x, z }, one) => ({
      solid: { id: `ball-${one}`, material: "steel", kind: "sphere", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT } },
      places: [{ position: { x, y: height, z }, rotation: UPRIGHT }],
    })),
  });
  assert.ok(made.success);
  const corners = cornersAt(made.value, 0);
  const nearest: number[] = places.map(() => Infinity);
  for (const corner of corners) {
    // A ball reaches below the floor by the half chord over the corner less the height of its middle.
    let depth: number = 0;
    for (const [one, { x, z }] of places.entries()) {
      const away: number = Math.hypot(corner.x - x, corner.z - z);
      nearest[one] = Math.min(nearest[one]!, away);
      if (away < radius) depth = Math.max(depth, Math.sqrt(radius * radius - away * away) - height);
    }
    assert.ok(Math.abs(corner.depth - depth) < 1e-7, `${corner.depth} is not ${depth}`);
  }
  // A sixth of its width is the longest edge under a ball, so a corner lies nearer than that to its middle.
  assert.ok(Math.max(...nearest) < (2 * radius) / 6);
});

test("a surface of up to 200000 triangles is divided, and one of more keeps its triangles and is told", () => {
  // Under the ball no edge may exceed 100 mm. Halving the one of 127 mm leaves edges of at most 90 mm.
  const ball: IAutoMovieRigSolid = {
    id: "ball", material: "steel", kind: "sphere", radius: 0.3,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT },
  };
  for (const [count, divides] of [[200_000, true], [200_001, false]] as const) {
    const indices: Uint32Array = Uint32Array.from({ length: 3 * count }, (_, i) => (i < 3 ? i : 3 + (i % 3)));
    const made = AutoMovieGeometrySurfaceMarks.prepare({
      // All other triangles lie 5 m away.
      positions: [0, 0, 0, 0, 0, 0.09, 0.09, 0, 0, 5, 0, 0, 5, 0, 0.09, 5.09, 0, 0],
      normals: Array.from({ length: 18 }, (_, i) => (i % 3 === 1 ? 1 : 0)),
      indices, seconds: [0], greatest: 0.1, keeps: 1,
      presses: [{ solid: ball, places: [{ position: { x: 0, y: 0.29, z: 0 }, rotation: UPRIGHT }] }],
    });
    assert.equal(made.success, divides);
    assert.deepEqual(made.success ? [] : made.errors.map(({ path, value }) => [path, value]), divides ? [] : [["$input.presses", count]]);
    assert.equal(made.value.indices.length, 3 * (divides ? count + 1 : count));
    // The dent is drawn at the corners that there are.
    assert.ok(Math.abs(Math.max(...made.value.read(0)) - 0.01) < 1e-7);
  }
});

test("plastic depth follows the prepared clock across release, rewinds and edits", () => {
  const upright = { x: 0, y: 0, z: 0, w: 1 };
  const pose = (y: number) => ({ position: { x: 0, y, z: 0 }, rotation: upright });
  for (const n of [8, 16]) {
    let reads: number = 0;
    const seconds = Array.from({ length: n }, (_, i) => 2 * i);
    const props: AutoMovieGeometrySurfaceMarks.IProps = {
      positions: [0, 0, 0, 0, 0, 0.125, 0.125, 0, 0],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0], indices: [0, 1, 2],
      seconds: new Proxy(seconds, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      }),
      presses: [{
        solid: { id: "plate", material: "steel", kind: "box", transform: pose(1),
          halfExtents: { x: 1, y: 1, z: 1 } },
        places: [null, pose(-0.25), null],
      }],
      greatest: 0.5, keeps: 0.25,
    };
    const made = AutoMovieGeometrySurfaceMarks.prepare(props);
    assert.ok(made.success);
    assert.equal(made.value.middles.length, 0);
    assert.deepEqual(made.value.moved, Uint32Array.of(0, 1, 2));
    assert.ok(reads <= n);
    const prepared: number = reads;
    seconds[1] = 3;
    for (const [t, depth] of [[4, 0.0625], [1, 0.125], [0, 0], [3, 0.125], [2, 0.25]] as const) {
      const current = made.value.read(t);
      assert.deepEqual(current, Float32Array.of(depth, depth, depth));
      current.fill(-1);
    }
    assert.equal(reads, prepared);
    const changed = AutoMovieGeometrySurfaceMarks.prepare(props);
    assert.ok(changed.success);
    assert.equal(changed.value.read(3)[0], 0.25);
    assert.ok(reads > prepared);
    seconds[1] = 2;
    assert.deepEqual(AutoMovieGeometrySurfaceMarks.prepare(props).value.read(1), made.value.read(1));
  }
});

test("unpressed triangles retain topology without reading geometry or normals", () => {
  for (const count of [16, 32]) {
    let reads: number = 0;
    const positions = new Proxy(Array.from({ length: count * 9 }, (_, i) => i), {
      get(target, key) {
        if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
        return Reflect.get(target, key);
      },
    });
    const indices: number[] = Array.from({ length: count * 3 }, (_, i) => i);
    const result = AutoMovieGeometrySurfaceMarks.prepare({
      positions, indices, normals: positions, seconds: [0, 1], greatest: 0.1,
      keeps: 0.5, presses: [],
    });
    assert.ok(result.success);
    assert.deepEqual(result.value.indices, Uint32Array.from(indices));
    assert.equal(result.value.moved.length, 0);
    assert.equal(result.value.middles.length, 0);
    for (const second of [1, 0, 0.5, 1])
      assert.deepEqual(result.value.read(second), new Float32Array(0));
    assert.equal(reads, 0);
    assert.equal(Array.from(positions).length, count * 9);
    assert.equal(reads, count * 9);
  }
});
