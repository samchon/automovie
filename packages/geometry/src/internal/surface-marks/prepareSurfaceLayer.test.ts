import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySurfaceLayer } from "../../space/AutoMovieGeometrySurfaceLayer";

test("the retained layer integrates to the deposit less each loss with distant faces omitted", () => {
  for (const n of [8, 16]) {
    let reads: number = 0;
    const mesh = Array.from({ length: n }, (_, i) => [
      32 * i, 0, 0, 32 * i, 0, 1, 32 * i + 1, 0, 0,
    ]).flat();
    const positions = new Proxy(mesh, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const seconds = [0, 2, 4];
    const props = {
      positions, indices: Array.from({ length: 3 * n }, (_, i) => i),
      up: { x: 0, y: 1, z: 0 }, repose: 90, seconds, presses: [], patches: [],
      lays: [{ places: [null, { x: 0, y: 2, z: 0 }], volumes: [0, 0.25], radius: 6 }],
      leaves: [0, 0, 0.125],
    };
    const made = AutoMovieGeometrySurfaceLayer.prepare(props);
    assert.ok(made.success);
    const { value } = made;
    assert.equal(value.laid, 0.25);
    assert.equal(value.taken, 0.125);
    assert.equal(reads, 9 * n);
    assert.deepEqual(value.indices, Uint32Array.of(0, 1, 2));
    const bytes = (layer: AutoMovieGeometrySurfaceLayer.IPrepared): number =>
      layer.positions.byteLength + layer.normals.byteLength + layer.indices.byteLength + layer.read(2).byteLength;
    const one: number = 2 * 9 * 8 + 3 * 4 + 3 * 4;
    assert.equal(bytes(value), one);
    seconds[1] = 3;
    for (const [time, volume] of [[4, 0.125], [0, 0], [3, 0.1875], [1, 0.125], [2, 0.25]] as const) {
      const depths = value.read(time);
      assert.ok(Math.abs((depths[0]! + depths[1]! + depths[2]!) / 6 - volume) < 1e-7);
      depths.fill(-1);
    }
    assert.equal(reads, 9 * n);
    seconds[1] = 2;
    const dense = AutoMovieGeometrySurfaceLayer.prepare({
      ...props, patches: [{ depth: 1, within: null }],
    });
    assert.ok(dense.success);
    assert.equal(bytes(dense.value), n * one);
    assert.deepEqual(value.read(2), AutoMovieGeometrySurfaceLayer.prepare(props).value.read(2));
  }
});

test("a uniform layer on a large triangle keeps the normal, volume and loss fraction", () => {
  for (const width of [1, 1e90]) {
    const area: number = width * width / 2;
    const layer = AutoMovieGeometrySurfaceLayer.prepare({
      positions: [0, 0, 0, 0, 0, width, width, 0, 0], indices: [0, 1, 2],
      up: { x: 0, y: 1, z: 0 }, repose: 45, seconds: [0, 1],
      patches: [{ depth: 0.5, within: null }], lays: [], presses: [], leaves: [0, area / 4],
    });
    assert.ok(layer.success);
    assert.deepEqual(layer.value.normals, Float64Array.of(0, 1, 0, 0, 1, 0, 0, 1, 0));
    assert.ok(Math.abs(layer.value.taken / area - 0.25) <= Number.EPSILON);
    assert.deepEqual(layer.value.read(0.5), Float32Array.of(0.375, 0.375, 0.375));
  }
});

/** A floor of 2 m by 2 m that faces up. */
const FLOOR = {
  positions: [-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1],
  indices: [0, 1, 2, 0, 2, 3],
  up: { x: 0, y: 1, z: 0 },
  repose: 45,
};

/** The greatest rise over run along the edges of a layer at one second. */
function steepest(
  { positions, indices, read }: AutoMovieGeometrySurfaceLayer.IPrepared,
  second: number,
): number {
  const depths: Float32Array = read(second);
  let most: number = 0;
  for (let first: number = 0; first < indices.length; first += 3)
    for (const [i, j] of [[0, 1], [1, 2], [2, 0]] as const) {
      const a: number = indices[first + i]!;
      const b: number = indices[first + j]!;
      const run: number = Math.hypot(...[0, 1, 2].map((axis) => positions[3 * b + axis]! - positions[3 * a + axis]!));
      most = Math.max(most, Math.abs(depths[b]! - depths[a]!) / run);
    }
  return most;
}

test("round patches rise to a tip at the repose, and near ones share it", () => {
  const radius: number = 0.3;
  const heap = (x: number) => ({ depth: 1, within: { place: { x, y: 0, z: 0 }, radius } });
  // Two middles count as neighbours up to the root of 3 radii, which is 0.52 m.
  const cases: readonly (readonly [places: readonly number[], peak: number])[] = [
    [[0], 0.3], [[-0.25, 0.25], 0.15], [[-0.5, 0.5], 0.3],
  ];
  for (const [places, peak] of cases) {
    const made = AutoMovieGeometrySurfaceLayer.prepare({
      ...FLOOR, seconds: [0], patches: places.map(heap), lays: [], presses: [],
    });
    assert.ok(made.success);
    const depths: Float32Array = made.value.read(0);
    for (const x of places) {
      let most: number = 0;
      for (const [corner, depth] of depths.entries())
        if (Math.hypot(made.value.positions[3 * corner]! - x, made.value.positions[3 * corner + 2]!) < 0.2)
          most = Math.max(most, depth);
      assert.ok(Math.abs(most - peak) < 1e-6, `${most} at ${x}`);
    }
    assert.ok(steepest(made.value, 0) <= 1 + 1e-5);
  }
});

test("a deposit that the border of a surface leaves too steep is told, and one within it is not", () => {
  const limit: number = Math.tan((45.5 * Math.PI) / 180);
  for (const [at, steep] of [[0, false], [-1, true]] as const) {
    const made = AutoMovieGeometrySurfaceLayer.prepare({
      ...FLOOR, seconds: [0], patches: [], presses: [],
      lays: [{ places: [{ x: at, y: 0, z: at }], volumes: [0.01], radius: 0.05 }],
    });
    assert.equal(made.success, !steep);
    assert.equal(steepest(made.value, 0) > limit, steep);
    if (!made.success)
      assert.deepEqual(made.errors.map(({ path }) => path), ["$input.repose"]);
  }
});

test("the told slope is the steepest edge, and it is told only beyond half a degree above the repose", () => {
  const limit: number = Math.tan((45.5 * Math.PI) / 180);
  const told: boolean[] = [];
  // The cap has a radius of 0.23 m, so the border cuts off half of the first one and nothing of the last one.
  for (let step: number = 0; step <= 4; ++step) {
    const made = AutoMovieGeometrySurfaceLayer.prepare({
      ...FLOOR, seconds: [0], patches: [], presses: [],
      lays: [{ places: [{ x: -1 + step / 16, y: 0, z: 0 }], volumes: [0.01], radius: 0.05 }],
    });
    const slope: number = steepest(made.value, 0);
    assert.equal(made.success, slope <= limit, `${slope}`);
    told.push(!made.success);
    if (!made.success)
      assert.ok(Math.abs(Number(made.errors[0]!.value) - (Math.atan(slope) * 180) / Math.PI) < 1e-3);
  }
  assert.deepEqual([told[0], told[4]], [true, false]);
});

test("a thin blade that rests in matter leaves a groove along its whole length", () => {
  const angle: number = Math.PI / 9;
  const made = AutoMovieGeometrySurfaceLayer.prepare({
    ...FLOOR, repose: 90, seconds: [0], patches: [{ depth: 0.05, within: null }], lays: [],
    presses: [{
      solid: {
        kind: "box", id: "blade", material: "steel", halfExtents: { x: 0.3, y: 0.05, z: 0.0025 },
        transform: { position: { x: 0, y: 0.05, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      places: [{
        position: { x: 0.011, y: 0.02, z: 0.0337 },
        rotation: { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) },
      }],
    }],
  });
  assert.ok(made.success);
  const { positions, read } = made.value;
  const cut: readonly number[] = Array.from(read(0).entries()).flatMap(([corner, depth]) =>
    (Math.abs(depth - 0.02) < 1e-6 ? [corner] : []));
  for (let step: number = -29; step <= 29; ++step) {
    const x: number = 0.011 + 0.01 * step * Math.cos(angle);
    const z: number = 0.0337 - 0.01 * step * Math.sin(angle);
    assert.ok(cut.some((corner) => Math.hypot(positions[3 * corner]! - x, positions[3 * corner + 2]! - z) <= 0.0025), `${step}`);
  }
});

test("matter that leaves between deposits thins every corner as row by row, also after all of it left", () => {
  const place = { x: 0, y: 1, z: 0 };
  const seconds: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const leaves: readonly number[] = [0, 0.04, 0.02, 0, 0.05, 0, 10, 0, 0.005];
  const props = {
    ...FLOOR, seconds, patches: [{ depth: 0.05, within: null }], presses: [],
    lays: [{
      places: seconds.map((second) => (second === 3 || second === 7 ? place : null)),
      volumes: seconds.map((second) => (second === 3 || second === 7 ? 0.01 : 0)),
      radius: 0.05,
    }],
  };
  const kept = AutoMovieGeometrySurfaceLayer.prepare(props);
  const made = AutoMovieGeometrySurfaceLayer.prepare({ ...props, leaves });
  assert.ok(kept.success && made.success);
  assert.deepEqual(made.value.positions, kept.value.positions);
  // Both deposits are equal, so the run that loses nothing shows the shape of one.
  const before: Float32Array = kept.value.read(2);
  const cap: readonly number[] = Array.from(kept.value.read(3), (depth, corner) => depth - before[corner]!);
  let expected: readonly number[] = Array.from(before);
  let held: number = 4 * 0.05;
  let last: readonly number[] = expected;
  for (const row of seconds) {
    if (row === 3 || row === 7) {
      expected = expected.map((depth, corner) => depth + cap[corner]!);
      held += 0.01;
    }
    const share: number = held > 0 ? Math.min(1, leaves[row]! / held) : 0;
    expected = expected.map((depth) => depth * (1 - share));
    held -= share * held;
    const depths: Float32Array = made.value.read(row);
    const middle: Float32Array = made.value.read(row - 0.5);
    for (const [corner, depth] of expected.entries()) {
      assert.ok(Math.abs(depths[corner]! - depth) < 1e-6);
      assert.ok(Math.abs(middle[corner]! - (depth + last[corner]!) / 2) < 1e-6);
    }
    last = expected;
  }
  assert.ok(Math.abs(made.value.laid - 0.02) < 1e-15);
  assert.ok(Math.abs(made.value.taken - 0.215) < 1e-12, `${made.value.taken}`);
});

/** The volume between a layer and its surface at one second, whose triangles all look up. */
function drawnVolume(
  { positions, indices, read }: AutoMovieGeometrySurfaceLayer.IPrepared,
  second: number,
): number {
  const depths: Float32Array = read(second);
  let volume: number = 0;
  for (let first: number = 0; first < indices.length; first += 3) {
    const a: number = indices[first]!;
    const b: number = indices[first + 1]!;
    const c: number = indices[first + 2]!;
    const across = (corner: number, axis: number): number => positions[3 * corner + axis]! - positions[3 * a + axis]!;
    const area: number = Math.abs(across(b, 2) * across(c, 0) - across(b, 0) * across(c, 2)) / 2;
    volume += (area * (depths[a]! + depths[b]! + depths[c]!)) / 3;
  }
  return volume;
}

test("tracks that cross and a deposit on a round patch stay within the repose and keep their volume", () => {
  const limit: number = Math.tan((45.5 * Math.PI) / 180);
  const seconds: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const track = (along: (way: number) => { x: number; y: number; z: number }) => ({
    places: seconds.map((row) => (row === 0 ? null : along(-0.45 + 0.1 * row))),
    volumes: seconds.map((row) => (row === 0 ? 0 : 0.0002)),
    radius: 0.05,
  });
  const cases = [
    { patches: [], lays: [track((way) => ({ x: way, y: 0, z: 0 })), track((way) => ({ x: 0.03, y: 0, z: way }))] },
    {
      patches: [{ depth: 1, within: { place: { x: 0, y: 0, z: 0 }, radius: 0.3 } }],
      lays: [{ places: [null, { x: 0.2, y: 0, z: 0 }], volumes: [0, 0.002], radius: 0.05 }],
    },
  ];
  for (const { patches, lays } of cases) {
    const made = AutoMovieGeometrySurfaceLayer.prepare({ ...FLOOR, seconds, patches, lays, presses: [] });
    assert.ok(made.success);
    const before: number = drawnVolume(made.value, 0);
    for (const row of seconds) {
      assert.ok(steepest(made.value, row) <= limit, `${steepest(made.value, row)} at ${row}`);
      const laid: number = lays.reduce((sum, { volumes }) => sum + volumes.slice(0, row + 1).reduce((a, b) => a + b, 0), 0);
      assert.ok(Math.abs(drawnVolume(made.value, row) - before - laid) < 1e-7, `${row}`);
    }
  }
});

test("matter that dries while solids pass keeps the balance of its volume in every row", () => {
  const rows: readonly number[] = [0, 1, 2, 3, 4, 5];
  const props = {
    ...FLOOR, repose: 90, patches: [{ depth: 0.05, within: null }], leaves: [0, 0.02, 0.01, 0, 0.03, 0.01],
    lays: [{ places: rows.map((row) => (row === 3 ? { x: 0.1, y: 1, z: 0 } : null)), volumes: rows.map((row) => (row === 3 ? 0.01 : 0)), radius: 0.2 }],
    presses: [{
      solid: {
        kind: "box", id: "block", material: "steel", halfExtents: { x: 0.1, y: 0.05, z: 0.2 },
        transform: { position: { x: 0, y: 0.05, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      places: rows.map((row) => ({
        position: { x: -0.5 + 0.2 * row, y: 0.01, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      })),
    }],
  } as const;
  const whole = AutoMovieGeometrySurfaceLayer.prepare({ ...props, seconds: rows });
  assert.ok(whole.success);
  let last: number = 0;
  for (const row of rows) {
    // The rows until then alone tell what had left by that second.
    const part = AutoMovieGeometrySurfaceLayer.prepare({ ...props, seconds: rows.slice(0, row + 1) });
    assert.ok(part.success);
    const { laid, taken } = part.value;
    assert.equal(laid, row < 3 ? 0 : 0.01);
    // More leaves than what dries, because the block takes some too.
    assert.ok(taken - last > props.leaves[row]!, `${taken - last} at ${row}`);
    assert.ok(Math.abs(drawnVolume(whole.value, row) - (4 * 0.05 + laid - taken)) < 1e-6, `${row}`);
    last = taken;
  }
});

test("a solid that rests is asked once for each corner, however long it rests and also after a deposit", () => {
  /** How often the place of the solid is read, which each line from a corner does once. */
  const ask = (rows: number, rests: boolean, volume: number) => {
    let reads: number = 0;
    const placeAt = (y: number) => ({
      get position() { ++reads; return { x: 0, y, z: 0 }; },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    const rest = placeAt(0.02);
    const seconds: readonly number[] = Array.from({ length: rows }, (_, row) => row);
    const made = AutoMovieGeometrySurfaceLayer.prepare({
      ...FLOOR, seconds, patches: [{ depth: 0.05, within: null }],
      lays: [{ places: seconds.map((row) => (row === 2 ? { x: 0, y: 1, z: 0 } : null)), volumes: seconds.map((row) => (row === 2 ? volume : 0)), radius: 0.05 }],
      presses: [{
        solid: {
          kind: "box", id: "block", material: "steel", halfExtents: { x: 0.1, y: 0.05, z: 0.1 },
          transform: { position: { x: 0, y: 0.05, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        // One that sinks by next to nothing is another place in every row.
        places: seconds.map((row) => (rests ? rest : placeAt(0.02 - row * 1e-12))),
      }],
    });
    assert.ok(made.success);
    const { positions, read } = made.value;
    const reach: number = 0.1 + Math.max(...read(2));
    let corners: number = 0;
    for (let i: number = 0; i < positions.length; i += 3)
      if (Math.max(Math.abs(positions[i]!), Math.abs(positions[i + 2]!)) <= reach) ++corners;
    return { reads, corners };
  };
  // The box around the solid takes three numbers from each of its eight corners.
  const box: number = 24;
  for (const volume of [0, 0.002]) {
    const few = ask(4, true, volume);
    assert.ok(few.reads > box + few.corners / 2, `${few.reads} for ${few.corners}`);
    assert.ok(few.reads <= box + few.corners, `${few.reads} for ${few.corners}`);
    assert.deepEqual(ask(8, true, volume), few);
    assert.ok(ask(8, false, volume).reads > 4 * few.reads);
  }
});

test("a solid that rests takes off as much as one that is read anew in each row", () => {
  const layer = (drift: number) => {
    const made = AutoMovieGeometrySurfaceLayer.prepare({
      ...FLOOR, seconds: [0, 1, 2, 3], patches: [{ depth: 0.05, within: null }],
      lays: [{ places: [null, null, { x: 0, y: 1, z: 0 }, null], volumes: [0, 0, 0.002, 0], radius: 0.05 }],
      presses: [{
        solid: {
          kind: "box", id: "blade", material: "steel", halfExtents: { x: 0.1, y: 0.05, z: 0.1 },
          transform: { position: { x: 0, y: 0.05, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        places: [0, 1, 2, 3].map((row) => ({
          position: { x: 0, y: 0.02 + row * drift, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        })),
      }],
    });
    assert.ok(made.success);
    return made.value;
  };
  const rest = layer(0);
  const anew = layer(1e-12);
  assert.deepEqual(rest.indices, anew.indices);
  assert.ok(Math.abs(rest.taken - anew.taken) < 1e-9, `${rest.taken} and ${anew.taken}`);
  for (const second of [0, 1, 1.5, 2, 3]) {
    const depths: Float32Array = anew.read(second);
    assert.ok(rest.read(second).every((depth, corner) => Math.abs(depth - depths[corner]!) < 1e-7));
  }
  // The second deposit lands under the solid too and is taken off again.
  const under: readonly number[] = Array.from(rest.read(2)).filter((_, corner) =>
    Math.max(Math.abs(rest.positions[3 * corner]!), Math.abs(rest.positions[3 * corner + 2]!)) < 0.09);
  assert.ok(under.length > 0 && under.every((depth) => Math.abs(depth - 0.02) < 1e-6));
});
