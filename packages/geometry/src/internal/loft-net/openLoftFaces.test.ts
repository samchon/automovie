import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { openLoftFaces } from "./openLoftFaces";
import { prepareLoftGraph } from "./prepareLoftGraph";
import { rateLoftFace } from "./rateLoftFace";

const { cos, sin } = AutoMovieGeometryMath;

/** Six even faces round a vertex. */
const INDICES: Uint32Array = Uint32Array.from(Array.from({ length: 6 }, (_, i) => [0, 1 + i, 1 + (i + 1) % 6]).flat());

/** Forms of the six faces after opening them, with their middle vertex at a height over the way to one of the others. */
function open(share: number, thin: { faces: Uint32Array; forms: Float64Array }, landed: boolean = true): { moved: boolean; forms: number[] } {
  const positions: Float64Array = Float64Array.from([
    share, 0, 0, ...Array.from({ length: 6 }, (_, i) => [cos(Math.PI * i / 3), sin(Math.PI * i / 3), 0]).flat(),
  ]);
  const normals: Float64Array = Float64Array.from({ length: 21 }, (_, i) => (i % 3 === 2 ? 1 : 0));
  const rim: Float64Array = positions.slice();
  // The skin is the plane, and the vertices round it stay where they are.
  openLoftFaces({
    graph: prepareLoftGraph(INDICES, new Int32Array(7), 7),
    indices: INDICES, positions, normals, count: 7, thin,
    land: (id, [x, y]) => ({ landed, point: id === 0 ? [x, y, 0] : [rim[3 * id]!, rim[3 * id + 1]!, 0], normal: [0, 0, 1] }),
  });
  return { moved: positions[0] !== share, forms: Array.from({ length: 6 }, (_, f) => rateLoftFace(INDICES, positions, normals, 3 * f)) };
}

const NONE = { faces: new Uint32Array(), forms: new Float64Array() };

test("a constrained strip can open against a face that was already thin at the cut", () => {
  // The horizontal freedom of the centre cannot open both tall sides to the same bound.
  // Only the left face had a narrow opening in the cut. With no such allowance both stay pressed.
  const indices = Uint32Array.of(0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1);
  const rim = Float64Array.of(0, 0, 0, 0.25, -1, 0, 0.25, 1, 0, -0.25, 1, 0, -0.25, -1, 0);
  const graph = prepareLoftGraph(indices, new Int32Array(5), 5);
  for (const allowed of [false, true]) {
    const positions = rim.slice();
    const normals = Float64Array.from(rim, (_, i) => Number(i % 3 === 2));
    let accepted: number = 0;
    const pressed = openLoftFaces({
      graph, indices, positions, normals, count: 5,
      thin: allowed ? { faces: Uint32Array.of(2), forms: Float64Array.of(0.2) } : NONE,
      land: (id, point) => ({
        landed: true,
        point: id === 0 ? point : [rim[3 * id]!, rim[3 * id + 1]!, 0],
        normal: [0, 0, 1],
        accept: () => { if (!id) accepted = point[0]; },
      }),
    });
    assert.equal(accepted, positions[0]);
    assert.deepEqual(positions.subarray(3), rim.subarray(3));
    assert.deepEqual(pressed, allowed ? [] : [0, 0]);
    if (!allowed) assert.deepEqual(positions, rim);
    else {
      assert.ok(rateLoftFace(indices, positions, normals, 0) >= 0.35);
      assert.ok(rateLoftFace(indices, positions, normals, 6) >= 2 * 0.2 / 3);
    }
  }
});

test("unfolding cannot trade a turned face for its outward neighbour or publish that landing", () => {
  // The centre starts beyond the right edge. The other landing just past
  // the left edge costs less in total but turns the left face over.
  const indices = Uint32Array.from([1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 0]);
  const fixed = [2, 0, 0, -1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
  const positions = Float64Array.from(fixed);
  const normals = Float64Array.from(fixed, (_, i) => Number(i % 3 === 2));
  const before = normals.slice();
  let accepted: number = 0;
  const pressed = openLoftFaces({
    indices, positions, normals, count: 5, thin: NONE,
    graph: prepareLoftGraph(indices, new Int32Array(5), 5),
    land: (id) => id === 0
      ? { landed: true, point: [-1.01, 0, 0], normal: [0.6, 0, 0.8], accept: () => { ++accepted; } }
      : { landed: true, point: [fixed[3 * id]!, fixed[3 * id + 1]!, 0], normal: [0, 0, 1] },
  });
  assert.ok(rateLoftFace(indices, positions, normals, 9) > 0);
  assert.deepEqual(pressed, [2]);
  assert.deepEqual(Array.from(positions), fixed);
  assert.deepEqual(normals, before);
  assert.equal(accepted, 0);
});

test("the two raised corners of a rim decide which side of their edge faces out", () => {
  // At the centre the tangent plane is z = 0. The lower edge at y = 0,
  // z = 1 has a normal sum of (0,-2,1) with the centre, so its face
  // points out only above y = 2. Halfway to the upper edge is too low.
  const fixed = [0, 0, 0, -3, 0, 1, 3, 0, 1, 3, 3, 0, -3, 3, 0];
  const positions = Float64Array.from(fixed);
  const normals = Float64Array.from([0, 0, 1, 0, -1, 0, 0, -1, 0, 0, 0, 1, 0, 0, 1]);
  const indices = Uint32Array.from([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]);
  let trials = 0;
  openLoftFaces({
    graph: prepareLoftGraph(indices, new Int32Array(5), 5),
    indices, positions, normals, count: 5, thin: NONE,
    land: (id, [x, y]) => {
      if (id === 0) {
        ++trials;
        return { landed: true, point: [x, y, 0], normal: [0, 0, 1] };
      }
      const k = 3 * id;
      return {
        landed: true,
        point: [fixed[k]!, fixed[k + 1]!, fixed[k + 2]!],
        normal: [normals[k]!, normals[k + 1]!, normals[k + 2]!],
      };
    },
  });
  assert.ok(positions[1]! > 2 && positions[1]! < 3);
  assert.ok(trials <= 8 * 3);
  for (let face = 0; face < indices.length; face += 3)
    assert.ok(rateLoftFace(indices, positions, normals, face) > 0);
});

test("a fold closer than a quarter of the tangent step leaves room to open a face", (): void => {
  // The bottom face points outward past y = 2. The opposite two
  // clearances agree at (y - 2) / sqrt(5) = 3 - y. Even a quarter
  // of that step from y = 2 crosses the crease at y = 2 + 1/8.
  const crease: number = 2 + 1 / 8;
  const fixed: number[] = [0, 2, 0, -3, 0, 1, 3, 0, 1, 3, 3, 0, -3, 3, 0];
  const positions: Float64Array = Float64Array.from(fixed);
  const normals: Float64Array = Float64Array.of(0, 0, 1, 0, -1, 0, 0, -1, 0, 0, 0, 1, 0, 0, 1);
  const indices: Uint32Array = Uint32Array.of(0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1);
  const trials: Uint32Array = new Uint32Array(5);
  let crossed: boolean = false;
  let accepted: number = 0;
  openLoftFaces({
    graph: prepareLoftGraph(indices, new Int32Array(5), 5),
    indices, positions, normals, count: 5, thin: NONE,
    land: (id, [x, y, z]) => {
      ++trials[id]!;
      if (id !== 0) {
        const k: number = 3 * id;
        return {
          landed: true,
          point: [fixed[k]!, fixed[k + 1]!, fixed[k + 2]!],
          normal: [normals[k]!, normals[k + 1]!, normals[k + 2]!],
        };
      }
      if (y <= crease) return { landed: true, point: [x, y, 0], normal: [0, 0, 1], accept: () => { accepted = y; } };
      crossed = true;
      // Orthogonal projection onto the slope with tangent (0,3,4).
      const t: number = (3 * (y - crease) + 4 * z) / 25;
      return { landed: true, point: [x, crease + 3 * t, 4 * t], normal: [0, -0.8, 0.6] };
    },
  });
  assert.ok(crossed && trials.every((n) => n <= 8 * 3));
  assert.ok(accepted > 2 && accepted <= crease);
  assert.equal(positions[1], accepted);
  assert.equal(positions[2], 0);
  assert.equal(normals[2], 1);
  for (let face: number = 0; face < indices.length; face += 3)
    assert.ok(rateLoftFace(indices, positions, normals, face) > 0);
});

test("a tilted shading normal cannot steal clearance from the narrower outward face", () => {
  // With a fixed rim the right side is 0.2 away, the left 0.3.
  // Projecting on the summed normals discounts the left by sqrt(5).
  const fixed = Float64Array.of(0.05, 0, 0, -0.25, -1, 0, 0.25, -1, 0, 0.25, 1, 0, -0.25, 1, 0);
  const positions = fixed.slice();
  const normals = Float64Array.of(0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0);
  const indices = Uint32Array.of(0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1);
  const worst = () => Math.min(...[0, 3, 6, 9].map((f) => rateLoftFace(indices, positions, normals, f)));
  const before = worst();
  let trials = 0;
  openLoftFaces({
    graph: prepareLoftGraph(indices, new Int32Array(5), 5),
    indices, positions, normals, count: 5, thin: NONE,
    land(id, [x, y]) {
      ++trials;
      const k = id * 3;
      return {
        landed: true,
        point: id ?[fixed[k]!, fixed[k + 1]!, 0] : [x, y, 0],
        normal: [normals[k]!, normals[k + 1]!, normals[k + 2]!],
      };
    },
  });
  assert.ok(worst() > before && Math.abs(positions[0]!) < 0.05);
  assert.deepEqual(positions.subarray(3), fixed.subarray(3));
  assert.ok(trials <= 5 * 8 * 3);
});

test("intersecting tangents on a smooth sphere leave a sound midpoint to sample", () => {
  // The first step goes to y = 1 in the tangent plane. On the unit
  // sphere the tangent intersection is at 1/(1+sqrt(2)). Halving
  // there skips y = 0.5 and stays below the lower edge at y = 0.32.
  const fixed = [0, 0, 0, -0.68, 0.32, 0, 0.68, 0.32, 0, 0.68, 1.68, 5, -0.68, 1.68, 5];
  const positions = Float64Array.from(fixed);
  const normals = Float64Array.from(fixed, (_, i) => Number(i % 3 === 2));
  const indices = Uint32Array.of(0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1);
  const steps: number[] = [];
  let first = -1;
  openLoftFaces({
    graph: prepareLoftGraph(indices, new Int32Array(5), 5),
    indices, positions, normals, count: 5, thin: NONE,
    land(id, [x, y, z]) {
      const k = 3 * id;
      if (id) return { landed: true, point:[fixed[k]!, fixed[k + 1]!, fixed[k + 2]!], normal: [0, 0, 1] };
      const length = Math.sqrt(x * x + y * y + (z + 1) * (z + 1));
      const i = steps.push(y) - 1;
      return {
        landed: true,
        point: [x / length, y / length, (z + 1) / length - 1],
        normal: [x / length, y / length, (z + 1) / length],
        accept: () => { if (first < 0) first = i; },
      };
    },
  });
  assert.equal(steps[1], steps[0]! / 2);
  assert.equal(first, 1);
  assert.ok(steps.length <= 8 * 3);
  for (let f = 0; f < 12; f += 3) assert.ok(rateLoftFace(indices, positions, normals, f) > 0);
});

test("a vertex close to its neighbour goes to the middle, and one that has turned faces over as well", (): void => {
  for (const share of [0.9, 1.5]) {
    const { moved, forms } = open(share, NONE);
    assert.ok(moved);
    for (const form of forms) assert.ok(form > 0.8, `${form} from ${share}`);
  }
});

test("only the faces beside a vertex that moved are rated again", () => {
  const side: number = 60;
  const wide: number = side + 1;
  const flat: number[] = Array.from({ length: wide * wide }, (_, id) => [id % wide, Math.floor(id / wide), 0]).flat();
  const plain: Uint32Array = Uint32Array.from(Array.from({ length: side * side }, (_, k) => {
    const id: number = Math.floor(k / side) * wide + k % side;
    return [id, id + 1, id + wide + 1, id, id + wide + 1, id + wide];
  }).flat());
  const normals: Float64Array = Float64Array.from(flat, (_, i) => Number(i % 3 === 2));
  const run = (pushed: readonly number[]): { reads: number; turned: number; pressed: readonly number[] } => {
    const positions: Float64Array = Float64Array.from(flat);
    for (const id of pushed) positions[3 * id]! += 1.5;
    let reads: number = 0;
    const indices: Uint32Array = new Proxy(plain, {
      get: (target, key) => {
        if (typeof key === "string" && key !== "length") ++reads;
        return Reflect.get(target, key, target) as unknown;
      },
    });
    const graph = prepareLoftGraph(plain, new Int32Array(wide * wide), wide * wide);
    const pressed = openLoftFaces({
      graph, indices, positions, normals: normals.slice(), count: wide * wide, thin: NONE,
      land: (_, [x, y]) => ({ landed: true, point: [x, y, 0], normal: [0, 0, 1] }),
    });
    const turned: number = Array.from({ length: plain.length / 3 }, (_, f) => rateLoftFace(plain, positions, normals, 3 * f)).filter((form) => form <= 0).length;
    return { reads, turned, pressed };
  };
  const [none, one, two] = [run([]), run([20 * wide + 20]), run([20 * wide + 20, 40 * wide + 40])];
  for (const { turned, pressed } of [none, one, two]) {
    assert.equal(turned, 0);
    assert.deepEqual(pressed, []);
  }
  // Each face is rated once at first, and each fold takes what lies beside it.
  assert.equal(none.reads, plain.length);
  assert.ok(one.reads > none.reads && one.reads < 1.2 * none.reads, `${one.reads} beside ${none.reads}`);
  assert.ok(Math.abs(two.reads - none.reads - 2 * (one.reads - none.reads)) <= 0.1 * (one.reads - none.reads), `${two.reads}`);
});

test("a move that does not reach the skin is refused, however far it opens the faces", (): void => {
  for (const share of [0.9, 1.5]) assert.equal(open(share, NONE, false).moved, false);
});

test("faces that are open stay as they are", (): void => {
  assert.equal(open(0.2, NONE).moved, false);
});

test("a face that is thin in the net stays while it keeps most of its form", (): void => {
  const all: Uint32Array = Uint32Array.from({ length: 6 }, (_, f) => f);
  const { forms } = open(0.9, { faces: all, forms: new Float64Array(6) });
  const own: Float64Array = Float64Array.from(forms);
  assert.equal(open(0.9, { faces: all, forms: own }).moved, false);
  assert.equal(open(0.9, { faces: all, forms: own.map((form) => 2 * form) }).moved, true);
});

test("a carried vertex leaves the inward notch where its neighbours average to the notch", (): void => {
  const rim = [[-3, 0], [3, 0], [3, 6], [0, 3], [-3, 6]];
  const positions = Float64Array.from([[0, 3], ...rim].flatMap(([x, y]) => [x!, y!, 0]));
  const fixed = positions.slice();
  const normals = Float64Array.from(positions, (_, i) => Number(i % 3 === 2));
  const indices = Uint32Array.from(rim.flatMap((_, i) => [0, i + 1, (i + 1) % rim.length + 1]));
  const count = rim.length + 1;
  const accepted = new Float64Array(3);
  openLoftFaces({
    graph: prepareLoftGraph(indices, new Int32Array(count), count),
    indices, positions, normals, count, thin: NONE,
    land: (id, [x, y]) => ({
      landed: true,
      point: id === 0 ? [x, y, 0] : [fixed[3 * id]!, fixed[3 * id + 1]!, 0],
      normal: [0, 0, 1],
      accept: () => { if (id === 0) accepted.set([x, y, 0]); },
    }),
  });
  assert.deepEqual(positions.subarray(3), fixed.subarray(3));
  assert.deepEqual(accepted, positions.subarray(0, 3));
  for (let f = 0; f < indices.length; f += 3)
    assert.ok(rateLoftFace(indices, positions, normals, f) > 0);
});

test("openLoftFaces prepares static vertex sides once and captures inverted faces in one pass", () => {
  // Multi-round inverted ring (same geometry as the fold test above, taking multiple rounds to open).
  const fixed: number[] = [0, 0, 0, -3, 0, 1, 3, 0, 1, 3, 3, 0, -3, 3, 0];
  const positions: Float64Array = Float64Array.from(fixed);
  const normals: Float64Array = Float64Array.from([0, 0, 1, 0, -1, 0, 0, -1, 0, 0, 0, 1, 0, 0, 1]);
  const plain: Uint32Array = Uint32Array.from([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]);
  let rounds: number = 0;
  let indexReads: number = 0;
  const indices: Uint32Array = new Proxy(plain, {
    get: (target, key) => {
      if (typeof key === "string" && key !== "length") ++indexReads;
      return Reflect.get(target, key, target) as unknown;
    },
  });
  const graph = prepareLoftGraph(plain, new Int32Array(5), 5);
  openLoftFaces({
    graph,
    indices,
    positions,
    normals,
    count: 5,
    thin: NONE,
    observe: (round, id, trial) => {
      if (id === 0 && trial === 0) rounds = Math.max(rounds, round + 1);
    },
    land: (id, [x, y]) => {
      if (id === 0) return { landed: true, point: [x, y, 0], normal: [0, 0, 1] };
      const k = 3 * id;
      return {
        landed: true,
        point: [fixed[k]!, fixed[k + 1]!, fixed[k + 2]!],
        normal: [normals[k]!, normals[k + 1]!, normals[k + 2]!],
      };
    },
  });
  assert.ok(positions[1]! > 2 && positions[1]! < 3);
  for (let face = 0; face < plain.length; face += 3)
    assert.ok(rateLoftFace(plain, positions, normals, face) > 0);
  // Old code rebuilt sides on every widen call across all 5 vertices x rounds (343 index reads);
  // caching static sides per vertex reduces this to 299 reads with identical final positions.
  assert.ok(rounds >= 2, `expected >= 2 rounds, got ${rounds}`);
  assert.ok(indexReads <= 310, `expected cached sides to keep indexReads <= 310, got ${indexReads}`);
});

test("outer openLoftFaces owns face rating cache across clean, moved, reflected and rolled-back patches at N and 2N (#8630)", () => {
  const buildGrid = (across: number, up: number, symmetric: boolean, fold: boolean) => {
    const wide: number = across + 1;
    const half: number = wide * (up + 1);
    const total: number = symmetric ? 2 * half : half;
    const flat: Float64Array = new Float64Array(3 * total);
    for (let id: number = 0; id < half; ++id) {
      const x: number = 1 + (id % wide);
      const y: number = Math.floor(id / wide);
      flat[3 * id] = x;
      flat[3 * id + 1] = y;
      flat[3 * id + 2] = 0;
      if (symmetric) {
        flat[3 * (half + id)] = -x;
        flat[3 * (half + id) + 1] = y;
        flat[3 * (half + id) + 2] = 0;
      }
    }
    const positions: Float64Array = flat.slice();
    const isRim = (id: number): boolean => id % wide % across === 0 || Math.floor(id / wide) % up === 0;
    if (fold) {
      for (let id: number = 0; id < half; ++id) {
        const gx: number = id % wide;
        const gy: number = Math.floor(id / wide);
        if (!isRim(id) && gy >= 2 && gy <= 4 && gx >= 2 && gx <= 4) {
          positions[3 * id + 1] = gy + 3.5;
          if (symmetric) positions[3 * (half + id) + 1] = gy + 3.5;
        }
      }
    }
    const normals: Float64Array = new Float64Array(3 * total);
    for (let id: number = 0; id < total; ++id) normals[3 * id + 2] = 1;
    const tris: number[] = [];
    for (let k: number = 0; k < across * up; ++k) {
      const id: number = Math.floor(k / across) * wide + (k % across);
      tris.push(id, id + 1, id + wide + 1, id, id + wide + 1, id + wide);
      if (symmetric) {
        const r: number = half + id;
        tris.push(r, r + wide + 1, r + 1, r, r + wide, r + wide + 1);
      }
    }
    const indices: Uint32Array = Uint32Array.from(tris);
    const graph = prepareLoftGraph(indices, new Int32Array(total), total);
    return { half, total, flat, positions, normals, indices, graph, isRim };
  };

  // Clean patch at N and 2N: zero moves, zero untangle calls, linear single rating pass.
  const cleanCounts = [6, 12].map((across) => {
    const g = buildGrid(across, 6, false, false);
    let posReads: number = 0;
    const trackedPos = new Proxy(g.positions, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++posReads;
        const v: unknown = Reflect.get(target, prop, target);
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    const pressed = openLoftFaces({
      graph: g.graph,
      indices: g.indices,
      positions: trackedPos,
      normals: g.normals,
      count: g.half,
      thin: NONE,
      land: (_, pt) => ({ landed: true, point: pt, normal: [0, 0, 1] }),
    });
    assert.deepEqual(pressed, []);
    return posReads;
  });
  assert.ok(cleanCounts[1]! <= 2.1 * cleanCounts[0]!, `clean reads N=${cleanCounts[0]}, 2N=${cleanCounts[1]}`);

  // Reflected folded patch entering untangleLoftFaces: all faces unfold cleanly and match independent rating.
  for (const across of [6, 12]) {
    const g = buildGrid(across, 8, true, true);
    const pressed = openLoftFaces({
      graph: g.graph,
      indices: g.indices,
      positions: g.positions,
      normals: g.normals,
      count: g.half,
      thin: NONE,
      land: (id, [x, y]) => ({
        landed: true,
        point: g.isRim(id) ? [g.flat[3 * id]!, g.flat[3 * id + 1]!, 0] : [Math.max(1, x), y, 0],
        normal: [0, 0, 1],
      }),
    });
    assert.deepEqual(pressed, []);
    for (let f: number = 0; f < g.indices.length; f += 3) {
      assert.ok(rateLoftFace(g.indices, g.positions, g.normals, f) > 0, `face ${f} turned`);
    }
    // Verify exact reflection preservation across both halves.
    for (let id: number = 0; id < g.half; ++id) {
      assert.equal(g.positions[3 * (g.half + id)], -g.positions[3 * id]!);
      assert.equal(g.positions[3 * (g.half + id) + 1], g.positions[3 * id + 1]);
    }
  }

  // Rolled-back patch (landed: false): positions stay untouched and independent rating still reports folded faces.
  const rb = buildGrid(6, 8, false, true);
  const before = rb.positions.slice();
  const rbPressed = openLoftFaces({
    graph: rb.graph,
    indices: rb.indices,
    positions: rb.positions,
    normals: rb.normals,
    count: rb.half,
    thin: NONE,
    land: (_, pt) => ({ landed: false, point: pt, normal: [0, 0, 1] }),
  });
  assert.ok(rbPressed.length > 0);
  assert.deepEqual(rb.positions, before);
});

test("openLoftFaces bounds setup bytes, incident visits, landings and cascading rollback across reflected patches", () => {
  const measureFloat64Bytes = <T>(fn: () => T): { readonly value: T; readonly bytes: number } => {
    const NativeF64 = globalThis.Float64Array;
    let bytes: number = 0;
    globalThis.Float64Array = new Proxy(NativeF64, {
      construct(target, args, newTarget): Float64Array {
        const arr = Reflect.construct(target, args, newTarget) as Float64Array;
        bytes += arr.byteLength;
        return arr;
      },
    });
    try {
      return { value: fn(), bytes };
    } finally {
      globalThis.Float64Array = NativeF64;
    }
  };

  // 1. Folded and clean symmetric grids at N and 2N through outer openLoftFaces: zero extra Float64
  // bytes on clean early-exit, local-patch-bounded setup bytes, linear incident visits, exact reflection.
  const runGrid = (across: number, fold: boolean) => {
    const up: number = 8;
    const wide: number = across + 1;
    const half: number = wide * (up + 1);
    const total: number = 2 * half;
    const flat: Float64Array = new Float64Array(3 * total);
    for (let id: number = 0; id < half; ++id) {
      const x: number = 1 + (id % wide);
      const y: number = Math.floor(id / wide);
      flat.set([x, y, 0], 3 * id);
      flat.set([-x, y, 0], 3 * (half + id));
    }
    const positions: Float64Array = flat.slice();
    const isRim = (id: number): boolean => id % wide % across === 0 || Math.floor(id / wide) % up === 0;
    if (fold) {
      for (let id: number = 0; id < half; ++id) {
        const gx: number = id % wide;
        const gy: number = Math.floor(id / wide);
        if (!isRim(id) && gy >= 2 && gy <= 4 && gx >= 2 && gx <= 4) {
          positions[3 * id + 1] = gy + 3.5;
          positions[3 * (half + id) + 1] = gy + 3.5;
        }
      }
    }
    const normals: Float64Array = new Float64Array(3 * total);
    for (let id: number = 0; id < total; ++id) normals[3 * id + 2] = 1;
    const tris: number[] = [];
    for (let k: number = 0; k < across * up; ++k) {
      const id: number = Math.floor(k / across) * wide + (k % across);
      const r: number = half + id;
      tris.push(id, id + 1, id + wide + 1, id, id + wide + 1, id + wide);
      tris.push(r, r + wide + 1, r + 1, r, r + wide, r + wide + 1);
    }
    const indices: Uint32Array = Uint32Array.from(tris);
    const rawGraph = prepareLoftGraph(indices, new Int32Array(total), total);
    let incidentVisits: number = 0;
    const countedIncident: typeof rawGraph.incident = new Proxy(rawGraph.incident, {
      get(target, prop): unknown {
        if (prop === "subarray") {
          return (start?: number, end?: number): ReturnType<typeof target.subarray> => {
            const sub: ReturnType<typeof target.subarray> = target.subarray(start, end);
            incidentVisits += sub.length;
            return sub;
          };
        }
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++incidentVisits;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    let landings: number = 0;
    const { value: pressed, bytes } = measureFloat64Bytes(() =>
      openLoftFaces({
        graph: { starts: rawGraph.starts, incident: countedIncident },
        indices,
        positions,
        normals,
        count: half,
        thin: NONE,
        land: (id, [x, y]) => {
          ++landings;
          return {
            landed: true,
            point: isRim(id) ? [flat[3 * id]!, flat[3 * id + 1]!, 0] : [Math.max(1, x), y, 0],
            normal: [0, 0, 1],
          };
        },
      }),
    );
    assert.deepEqual(pressed, []);
    for (let f: number = 0; f < indices.length; f += 3) {
      assert.ok(rateLoftFace(indices, positions, normals, f) > 0, `face ${f} turned`);
    }
    for (let id: number = 0; id < half; ++id) {
      assert.equal(positions[3 * (half + id)], -positions[3 * id]!);
      assert.equal(positions[3 * (half + id) + 1], positions[3 * id + 1]);
    }
    return { bytes, incidentVisits, landings, faceBytes: (indices.length / 3) * 8 };
  };
  const cleanSmall = runGrid(12, false);
  assert.equal(cleanSmall.landings, 0);
  assert.equal(cleanSmall.incidentVisits, 0);
  assert.equal(cleanSmall.bytes, cleanSmall.faceBytes);
  const small = runGrid(12, true);
  const large = runGrid(24, true);
  assert.ok(small.landings > 0 && large.landings > 0);
  // Extra Float64 bytes beyond the forms table stay bounded to the local folded patch when clean width doubles.
  const smallExtra: number = small.bytes - small.faceBytes;
  const largeExtra: number = large.bytes - large.faceBytes;
  assert.ok(
    largeExtra <= 1.5 * smallExtra + 1024,
    `extra Float64 bytes grew across clean width: N=${smallExtra}, 2N=${largeExtra}`,
  );
  // Doubling grid width with the same local fold does not multiply incident visits beyond linear mesh scan.
  assert.ok(
    large.incidentVisits <= 2.2 * small.incidentVisits,
    `incident visits scaled superlinearly: N=${small.incidentVisits}, 2N=${large.incidentVisits}`,
  );

  // 2. Outer openLoftFaces cascading rollback across reflected halves when restoring A folds (A, B).
  const half: number = 10;
  const total: number = 2 * half;
  const baseHalf: readonly (readonly [number, number, number])[] = [
    [2.5, 0, 0],
    [1.5, 0, 0],
    [2.6, 1, 0],
    [2.6, -1, 0],
    [2.8, 1, 0],
    [2.8, -1, 0],
    [3.5, -1, 0],
    [3.5, 1, 0],
    [1.4, 1, 0],
    [1.4, -1, 0],
  ];
  const fixed: Float64Array = new Float64Array(3 * total);
  for (let id: number = 0; id < half; ++id) {
    const [x, y, z] = baseHalf[id]!;
    fixed.set([x, y, z], 3 * id);
    fixed.set([-x, y, z], 3 * (half + id));
  }
  const positions: Float64Array = fixed.slice();
  const normals: Float64Array = new Float64Array(3 * total);
  for (let id: number = 0; id < total; ++id) normals[3 * id + 2] = 1;
  const halfTris: readonly number[] = [
    0, 4, 5,
    0, 6, 7,
    0, 2, 1,
    0, 1, 3,
    1, 8, 9,
    1, 2, 8,
    1, 9, 3,
  ];
  const tris: number[] = [...halfTris];
  for (let f: number = 0; f < halfTris.length; f += 3) {
    tris.push(half + halfTris[f]!, half + halfTris[f + 2]!, half + halfTris[f + 1]!);
  }
  const indices: Uint32Array = Uint32Array.from(tris);
  const graph = prepareLoftGraph(indices, new Int32Array(total), total);
  let accepted: number = 0;
  const pressed = openLoftFaces({
    graph,
    indices,
    positions,
    normals,
    count: half,
    thin: NONE,
    land: (id) => {
      if (id === 0) {
        return { landed: true, point: [3.6, 0, 0], normal: [0, 0, 1], accept: () => { ++accepted; } };
      }
      if (id === 1) {
        return { landed: true, point: [2.7, 0, 0], normal: [0, 0, 1], accept: () => { ++accepted; } };
      }
      return {
        landed: true,
        point: [fixed[3 * id]!, fixed[3 * id + 1]!, fixed[3 * id + 2]!],
        normal: [0, 0, 1],
      };
    },
  });
  assert.ok(pressed.includes(0));
  assert.equal(accepted, 0);
  assert.deepEqual(positions, fixed);
  for (let f: number = 0; f < indices.length; f += 3) {
    if (f === 0 || f === halfTris.length) continue;
    assert.ok(rateLoftFace(indices, positions, normals, f) > 0, `outer rollback left face ${f} turned`);
  }
});
