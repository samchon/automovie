import { AutoMovieGeometryMeshExtract } from "./AutoMovieGeometryMeshExtract";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieMeshSectionCut,
  IAutoMovieMillimeterMesh,
} from "@automovie/interface";

test("work bounds G3 GM6 reuses half-open triangle spans and welds on shuffled cuts", () => {
  const frame: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [0, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  };
  for (const n of [32, 64]) {
    const positions: number[] = [];
    const indices: number[] = [];
    const faces: number[][] = [];
    for (let i: number = 0; i < n; ++i) {
      const z: number = 2 * i;
      positions.push(0, 0, z, 2, 1, z, 0, 2, z + 1);
      faces.push([3 * i, 3 * i + 1, 3 * i + 2]);
      indices.push(...faces[i]!);
    }
    let corners: number = 0;
    let coordinates: number = 0;
    function counted(values: number[], visit: () => void): number[] {
      const data = values.slice();
      values.forEach((_: number, i: number) => Object.defineProperty(data, i, {
        get(): number { visit(); return values[i]!; },
      }));
      return data;
    }
    const mesh = {
      positions: counted(positions, () => { ++coordinates; }),
      indices: counted(indices, () => { ++corners; }),
    };
    const prepared = AutoMovieGeometryMeshExtract.prepareOutline(mesh, frame, 2);
    const options = { directions: [[1, 0], [0, 1]] as const };
    const stations = Array.from({ length: n }, (_, i: number) => 2 * i + 0.5);
    const projected = AutoMovieGeometryMeshExtract.projectParallelSections(positions, faces, stations);
    for (const station of [...stations].reverse()) {
      const id: number = Math.floor(station / 2);
      const cut = prepared([station], options)[0]!;
      const direct = AutoMovieGeometryMeshExtract.outline(
        { positions, indices: faces[id]! }, frame, [station], 2, options,
      )[0]!;
      assert.deepEqual(cut, direct);
      assert.equal(cut.count, 2);
      assert.equal(cut.extremes![0]!.reach, projected.firstAxis[id]![0]!.right);
      assert.equal(cut.extremes![1]!.reach, projected.secondAxis[id]![0]!.right);
    }
    const batch = prepared([1, 0, 1, 2.5, -1, 2 * n]);
    assert.deepEqual(batch.map((cut) => cut.count), [2, 0, 2, 2, 0, 0]);
    assert.deepEqual(batch[0], batch[2]);
    assert.ok(corners <= 12 * n, `${corners} reads for ${n} triangles`);
    assert.ok(coordinates <= 60 * n, `${coordinates} coordinate reads`);
    assert.ok(3 * n * n > 12 * n);
  }
});

test("work bounds G3 GM6 keeps source order in ties and isolates prepared frame axes", () => {
  const axes: Parameters<typeof AutoMovieGeometryMeshExtract.prepareAlong>[1] =
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const mesh = {
    positions: [0, 1, 0, 2, 1, 0, 0, 3, 2, 4, 0, 0, 6, 0, 0, 4, 4, 2],
    indices: [0, 1, 2, 3, 4, 5],
  };
  const reader = AutoMovieGeometryMeshExtract.prepareAlong(mesh, axes);
  const direct = AutoMovieGeometryMeshExtract.prepareUpright(mesh);
  axes[2][2] = -1;
  for (const station of [2000, 1500, 2000, 1000, 3000]) {
    const cut = reader.cut(station, false, [[1, 0]]);
    assert.deepEqual(cut, direct.cut(station, false, [[1, 0]]));
    if (station === 2000) assert.ok(cut.extremes![0]!.point[0] < 4000);
  }
});

test("upright cuts use referenced height, all three owners and independent returned contours", (): void => {
  const positions: number[] = [
    0, 2, 0, 1, 2, 0, 0, 2, 1, 0, 4, 0,
    2, 1, 0, 3, 3, 1, 2, 5, 0, 0, 99, 0,
  ];
  const shell: number[] = [0, 1, 3, 1, 2, 3, 2, 0, 3, 0, 2, 1];
  const indices: number[] = [...shell, 4, 5, 6];
  const coordinates: number[] = [0, 0, 0, 0, 0, 0, 1, 1].flatMap((owner) => [owner, 0, 0]);
  const reader = AutoMovieGeometryMeshExtract.prepareUpright({
    positions, indices, coordinates, owners: ["shell", "tab"],
  }, (owner) => owner === "shell");
  assert.equal(reader.floor, 1000);
  assert.equal(reader.crown, 5000);
  const frame: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [0, 1000, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  };
  const scaled: number[] = positions.map((value) => value * 1000);
  const all = AutoMovieGeometryMeshExtract.outline({ positions: scaled, indices }, frame, [2000], 1)[0]!;
  const part = AutoMovieGeometryMeshExtract.outline({ positions: scaled, indices: shell }, frame, [2000], 1)[0]!;
  positions.fill(0);
  indices.fill(0);
  coordinates.fill(0);
  assert.deepEqual(reader.cut(2000, false), all);
  const selected: IAutoMovieMeshSectionCut = reader.cut(2000, true);
  assert.deepEqual(selected, part);
  assert.equal(selected.outer.length, 1);
  assert.ok(all.count > selected.count);
  selected.flags.push("modified");
  selected.loops.length = 0;
  assert.deepEqual(reader.cut(2000, true), part);
  assert.equal(reader.cut(4001, false).count, 0);
  assert.deepEqual(reader.cut(2000, false), all);
  // The cut at 3 m halves the shell's legs of one metre and passes the tab's corner
  // at 3 m along X and 1 m along Z.
  for (const [chosen, expected] of [[true, [500, 500]], [false, [1000, 3000]]] as const)
    reader.cut(2000, chosen, [[1, 0], [0, 1]]).extremes!.forEach(({ reach }, i) =>
      assert.ok(nclose(reach, expected[i]!, 1e-9), `${chosen} ${i}: ${reach}`));
  assert.deepEqual(reader.cut(2000, true), part);
});

/** A wall one metre high over a plan of corners in metres, one quad for each step. */
function wallOver(plan: readonly (readonly [number, number])[]): { positions: number[]; indices: number[] } {
  return {
    positions: plan.flatMap(([x, z]) => [x, 0, z, x, 1, z]),
    indices: plan.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3]),
  };
}

/** Area inside a closed run of points. */
function areaOf(points: readonly (readonly [number, number])[]): number {
  return Math.abs(points.reduce((sum, [a, b], i) => {
    const [c, d] = points[(i + 1) % points.length]!;
    return sum + (a * d - b * c) / 2;
  }, 0));
}

test("identical upright cuts compare directions without projecting the surface again", () => {
  const mesh = wallOver([[0, 0], [2, 0], [2, 1], [0, 1], [0, 0]]);
  const reader = AutoMovieGeometryMeshExtract.prepareUpright(mesh);
  for (const count of [8, 16]) {
    let reads = 0;
    const directions = Array.from({ length: count }, (_, i) => {
      const xy: [number, number] = i % 2 ? [1, 0] : [0, 1];
      return new Proxy(xy, {
        get(target, key, receiver) {
          if (key === "0" || key === "1") ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
    });
    const cut = () => reader.cut(250, false, directions);
    const first = cut();
    assert.ok(reads > 2 * count);
    reads = 0;
    const repeat = cut();
    assert.deepEqual(repeat, first);
    assert.notEqual(repeat.extremes, first.extremes);
    assert.equal(reads, 2 * count);
    directions[0]![1] = -1;
    reads = 0;
    const changed = cut();
    assert.ok(reads > 2 * count);
    assert.equal(changed.extremes![0]!.reach, 0);
    assert.equal(first.extremes![0]!.reach, 2000);
    directions[0]![1] = 1;
    assert.deepEqual(cut(), first);
  }
});

for (const magnitude of [2 ** 1023, 1.5 * 2 ** 1023]) {
  test(`outline and interval crossings survive opposite heights of ${magnitude}`, () => {
    const positions = [-8, -8, -magnitude, 8, 0, magnitude, 0, 8, magnitude];
    const station = magnitude / 2;
    const frame: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
      origin: [0, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    };
    for (const indices of [[0, 1, 2], [0, 2, 1]]) {
      const [cut] = AutoMovieGeometryMeshExtract.outline(
        { positions, indices }, frame, [station], 2, { directions: [[1, 0], [0, 1]] },
      );
      // Both crossings are three quarters of the way up their edges.
      assert.deepEqual(cut!.extremes, [
        { point: [4, -2, station], reach: 4 },
        { point: [-2, 4, station], reach: 4 },
      ]);
      const spans = AutoMovieGeometryMeshExtract.projectParallelSections(positions, [indices], [station], 2);
      assert.deepEqual(spans.firstAxis, [[{ left: -2, right: 4 }]]);
      assert.deepEqual(spans.secondAxis, spans.firstAxis);
    }
  });
}

test("transverse coordinates interpolate across a span wider than binary64", () => {
  const m = 2 ** 1023;
  const spans = AutoMovieGeometryMeshExtract.projectParallelSections(
    [-m, 0, -1, m, 1, 1, 0, 2, 1], [[0, 1, 2]], [0], 2,
  );
  assert.deepEqual(spans.firstAxis, [[{ left: -m / 2, right: 0 }]]);
  assert.deepEqual(spans.secondAxis, [[{ left: 0.5, right: 1 }]]);
});

test("outline winding follows the face order when edge subtraction overflows", () => {
  const height = 2 ** 1023;
  const size = 2 ** 990;
  const positions = [0, 0, -height, size, 0, height, 0, size, height];
  const frame: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [0, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  };
  const forward = [[0, size / 2], [size / 2, 0]];
  for (const indices of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
    const cuts = AutoMovieGeometryMeshExtract.outline({ positions, indices }, frame, [0, 0], 2);
    assert.deepEqual(cuts[0]!.loops, [{ points: forward, closed: false }]);
    assert.deepEqual(cuts[1], cuts[0]);
    const [back] = AutoMovieGeometryMeshExtract.outline({ positions, indices: indices.reverse() }, frame, [0], 2);
    assert.deepEqual(back!.loops, [{ points: [...forward].reverse(), closed: false }]);
  }
});

test("a cut closes a gap in a shell only up to the length it is asked to", (): void => {
  // A square tube of 100 mm whose front wall leaves a slit of 20 mm.
  const reader = AutoMovieGeometryMeshExtract.prepareUpright(
    wallOver([[0.06, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], [0, 0], [0.04, 0]]));
  const open: IAutoMovieMeshSectionCut = reader.cut(300, false);
  assert.deepEqual(open.outer, []);
  assert.ok(open.flags.includes("unclosed: 1 chains left open"));
  const closed: IAutoMovieMeshSectionCut = reader.cut(300, false, [], 25);
  assert.equal(closed.outer.length, 1);
  assert.ok(nclose(areaOf(closed.outer[0]!.points), 10_000, 1e-6));
  assert.ok(closed.flags.includes("bridged: 20.000 mm"));
  assert.deepEqual(closed.loops, open.loops, "the chains themselves stay as they were cut");
  const short: IAutoMovieMeshSectionCut = reader.cut(300, false, [], 15);
  assert.deepEqual(short.outer, []);
  assert.ok(short.flags.includes("unclosed: 1 chains left open past the 15 mm bridge"));
  assert.deepEqual(reader.cut(300, false), open);
});

test("a cut joins ends that lie on one point of a mesh whose corners are not shared", (): void => {
  // The first and the last corner are the same place, once rounded the other way.
  const seam: number = 0.1 + 0.2;
  assert.notEqual(seam, 0.3);
  const cut: IAutoMovieMeshSectionCut = AutoMovieGeometryMeshExtract.prepareUpright(
    wallOver([[0.3, 0], [0.5, 0], [0.5, 0.5], [0, 0.5], [0, 0], [seam, 0]])).cut(300, false);
  assert.equal(cut.outer.length, 1);
  assert.equal(cut.outer[0]!.points.length, cut.count - 1, "the shared corner is told once");
  assert.ok(nclose(areaOf(cut.outer[0]!.points), 250_000, 1e-6));
  assert.ok(!cut.flags.some((flag) => flag.startsWith("bridged") || flag.startsWith("unclosed")));
});

test("outline skips direction reads and neighbour comparisons when omitted", () => {
  const mesh = { positions: [0, 0, 0, 10, 0, 0, 0, 10, 10], indices: [0, 1, 2] };
  const frame: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [0, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  };
  for (const count of [4, 8]) {
    let reads = 0;
    const direction = new Proxy<[number, number]>([0, 1], {
      get(pair, key, receiver) {
        if (key === "0" || key === "1") ++reads;
        return Reflect.get(pair, key, receiver);
      },
    });
    const stations = Array.from({ length: count }, (_, i) => i + 1);
    const plain = AutoMovieGeometryMeshExtract.outline(mesh, frame, stations, 2);
    assert.ok(plain.every((cut) => cut.extremes?.length === 0));
    assert.equal(reads, 0);
    const projected = AutoMovieGeometryMeshExtract.outline(mesh, frame, stations, 2, { directions: [direction] });
    assert.equal(reads, 2);
    assert.deepEqual(projected.map((cut) => cut.extremes![0]!.reach), stations);
    reads = 0;
    const compared = AutoMovieGeometryMeshExtract.outline(mesh, frame, stations, 2, { directions: [direction], jump: 1 });
    assert.equal(reads, 2 + 2 * (count - 2));
    assert.deepEqual(compared, projected);
    assert.deepEqual(projected.map((cut) => ({ ...cut, extremes: [] })), plain);
  }
});

test("outline traces closed and open sections and flags what leaves its neighbours", (): void => {
  const positions: number[] = [];
  for (let c: number = 0; c < 8; c++)
    positions.push((c & 1) * 10, ((c >> 1) & 1) * 10, ((c >> 2) & 1) * 10);
  const cube: IAutoMovieMillimeterMesh = {
    positions,
    indices: [
      0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0,
      4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
    ],
  };
  const world: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [0, 0, 0],
    axes: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  };
  const cuts: IAutoMovieMeshSectionCut[] = AutoMovieGeometryMeshExtract.outline(
    cube,
    world,
    [5],
    2,
    { directions: [[1, 0], [0, 1], [-1, 0], [0, -1], [Math.SQRT1_2, Math.SQRT1_2]] },
  );
  assert.deepStrictEqual(cuts.length, 1, "stations");
  const cut: IAutoMovieMeshSectionCut = cuts[0]!;
  assert.deepStrictEqual(cut.station, 5, "station");
  assert.deepStrictEqual(cut.count, 8, "crossings");
  assert.deepStrictEqual(cut.loops.length, 1, "one loop");
  assert.deepStrictEqual(cut.loops[0]!.points.length, 8, "loop points");
  assert.deepStrictEqual(cut.loops[0]!.closed, true, "closed");
  assert.deepStrictEqual(cut.outer, cut.loops, "outer boundary");
  assert.deepStrictEqual(cut.flags, [], "no flags");
  assert.deepStrictEqual(cut.extremes![0]!.reach, 10, "+a");
  assert.deepStrictEqual(cut.extremes![1]!.reach, 10, "+b");
  // Opposite directions can project precisely onto either signed zero.
  assert.ok(cut.extremes![2]!.reach === 0, "-a");
  assert.ok(cut.extremes![3]!.reach === 0, "-b");
  assert(nclose(cut.extremes![4]!.reach, 10 * Math.SQRT2, 1e-12), "+a+b");

  const triangle: IAutoMovieMillimeterMesh = {
    positions: [0, 0, 0, 10, 0, 0, 0, 10, 10],
    indices: [0, 1, 2],
  };
  const open: IAutoMovieMeshSectionCut[] = AutoMovieGeometryMeshExtract.outline(
    triangle,
    world,
    [5],
    2,
  );
  assert.deepStrictEqual(
    open[0]!.flags.some((flag: string): boolean => flag.startsWith("open:")),
    true,
    "open flag",
  );

  const prepared: ReturnType<typeof AutoMovieGeometryMeshExtract.prepareOutline> =
    AutoMovieGeometryMeshExtract.prepareOutline(triangle, world, 2);
  const batch: IAutoMovieMeshSectionCut[] = prepared([1, 2, 9], { directions: [[0, 1]], jump: 0.5 });
  const isolated: IAutoMovieMeshSectionCut = prepared([2])[0]!;
  assert.deepStrictEqual(
    isolated.flags,
    [
      "open: 2 dangling crossings in 1 broken chains",
      "unclosed: 1 chains left open",
    ],
    "triangle cut flags",
  );
  assert.deepStrictEqual(
    batch[1]!.flags.filter(
      (flag: string): boolean => !flag.startsWith("jump "),
    ),
    isolated.flags,
    "batched cut flags",
  );
  assert(batch[1]!.flags.includes("jump 0,1: -3.000 mm"), "batched jump");
});

test("prepareAlong cuts across the second of its axes", (): void => {
  // A box of 2 m by 1 m by 1 m, cut along +X.
  const boxPositions: number[] = [];
  for (let c: number = 0; c < 8; ++c)
    boxPositions.push((c & 1) * 2, (c >> 1) & 1, (c >> 2) & 1);
  const boxIndices: number[] = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0,
    4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
  ];
  const alongX = AutoMovieGeometryMeshExtract.prepareAlong(
    { positions: boxPositions, indices: boxIndices },
    [
      [0, 1, 0],
      [1, 0, 0],
      [0, 0, -1],
    ],
  );
  assert.equal(alongX.floor, 0);
  assert.equal(alongX.crown, 2000);
  const midCut: IAutoMovieMeshSectionCut = alongX.cut(1000, false);
  assert.equal(midCut.outer.length, 1);
  assert.ok(nclose(areaOf(midCut.outer[0]!.points), 1_000_000, 1e-3));
});

/** A tube of one unit height over a closed plan of corners, open above and below. */
function tubeOver(plan: readonly (readonly [number, number])[]): { positions: number[]; indices: number[] } {
  const at = (k: number): number => k % (2 * plan.length);
  return {
    positions: plan.flatMap(([x, z]) => [x, 0, z, x, 1, z]),
    indices: plan.flatMap((_, i) => [
      2 * i, 2 * i + 1, at(2 * i + 2), at(2 * i + 2), 2 * i + 1, at(2 * i + 3),
    ]),
  };
}

const UPRIGHT: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
  origin: [0, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
};

test("a section keeps detail finer than the weld of a far part that it does not cross", (): void => {
  // A tube of a thousandth of a millimetre. A face a million kilometres away lies
  // above the cut, where a share of 1e-12 of its distance is a whole millimetre.
  const side: number = 1e-6;
  const tube = tubeOver([[0, 0], [side, 0], [side, side], [0, side]]);
  const crowded = {
    positions: [...tube.positions, 1e9, 0.6, 0, 1e9, 0.9, 0, 1e9, 0.6, 1],
    indices: [...tube.indices, 8, 9, 10],
  };
  const alone: IAutoMovieMeshSectionCut = AutoMovieGeometryMeshExtract.prepareUpright(tube).cut(500, false);
  assert.equal(alone.count, 8);
  assert.equal(alone.outer.length, 1);
  assert.deepEqual(alone.flags, []);
  assert.ok(nclose(areaOf(alone.outer[0]!.points), 1e-6, 1e-18));
  assert.deepEqual(AutoMovieGeometryMeshExtract.prepareUpright(crowded).cut(500, false), alone);
  const scaled = {
    positions: crowded.positions.map((value) => value * 1000), indices: crowded.indices,
  };
  const reader = AutoMovieGeometryMeshExtract.prepareOutline(scaled, UPRIGHT, 1);
  for (const cut of [
    ...AutoMovieGeometryMeshExtract.outline(scaled, UPRIGHT, [500], 1),
    ...reader([500]), ...reader([500, 400]).slice(0, 1),
  ]) {
    assert.equal(cut.count, 8);
    assert.equal(cut.outer.length, 1);
    assert.ok(nclose(areaOf(cut.outer[0]!.points), 1e-6, 1e-18));
  }
});

test("a section joins ends that only the subtraction of a distant origin parts", (): void => {
  // The two ends are neighbouring numbers at 300. Less 2^30, whose neighbours lie
  // 2^-23 apart, they fall on both sides of the middle between two of those.
  const far: number = 2 ** 30;
  const start: number = 300 + 2 ** -24;
  const end: number = start + 2 ** -44;
  assert.equal(end - far - (start - far), 2 ** -23);
  const wall = wallOver([[start, 0], [500, 0], [500, 500], [0, 500], [0, 0], [end, 0]]);
  const frame: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [far, 0, far], axes: UPRIGHT.axes,
  };
  const reader = AutoMovieGeometryMeshExtract.prepareOutline(wall, frame, 1);
  for (const [cut] of [AutoMovieGeometryMeshExtract.outline(wall, frame, [0.5], 1), reader([0.5])]) {
    assert.equal(cut!.outer.length, 1);
    assert.ok(!cut!.flags.some((flag) => flag.startsWith("bridged") || flag.startsWith("unclosed")));
    // Every coordinate less the origin is within half of 2^-23 of the true one.
    assert.ok(nclose(areaOf(cut!.outer[0]!.points.map(([z, x]) => [z + far, x + far])), 250_000, 2000 * 2 ** -23));
  }
});

test("a height outside the referenced span reads no direction and gives an empty section", (): void => {
  const reader = AutoMovieGeometryMeshExtract.prepareUpright(tubeOver([[0, 0], [1, 0], [1, 1], [0, 1]]));
  let reads: number = 0;
  const direction = new Proxy<[number, number]>([1, 0], {
    get(pair, key, receiver) {
      if (key === "0" || key === "1") ++reads;
      return Reflect.get(pair, key, receiver);
    },
  });
  assert.ok(reader.cut(500, false, [direction]).count > 0);
  assert.ok(reads > 0);
  reads = 0;
  for (const height of [-1, 0, 1000 + 2 ** -43, 2000])
    assert.deepEqual(reader.cut(height, false, [direction]), {
      station: height, count: 0, loops: [], outer: [], extremes: null, flags: [],
    });
  assert.equal(reads, 0);
  // A vertex on the plane counts as above it, so the top still has its section.
  assert.equal(reader.cut(1000, false).outer.length, 1);
});

test("prepareAlong cuts a leaning box across its own length", (): void => {
  // The axes lean by the angle of a 3-4-5 triangle, so no product with them is exact.
  const axes: Parameters<typeof AutoMovieGeometryMeshExtract.prepareAlong>[1] =
    [[0.8, -0.6, 0], [0.6, 0.8, 0], [0, 0, 1]];
  const positions: number[] = [];
  for (let c: number = 0; c < 8; ++c) {
    const [u, v, w] = [(c & 1) * 2, ((c >> 1) & 1) * 3, (c >> 2) & 1];
    positions.push(...[0, 1, 2].map((k) => u * axes[0][k]! + v * axes[1][k]! + w * axes[2][k]!));
  }
  const reader = AutoMovieGeometryMeshExtract.prepareAlong({
    positions,
    indices: [
      0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0,
      4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
    ],
  }, axes);
  // Seven roundings of numbers up to 3000 mm go into a height.
  const allowed: number = 32 * 3000 * Number.EPSILON;
  assert.ok(nclose(reader.floor, 0, allowed));
  assert.ok(nclose(reader.crown, 3000, allowed));
  for (const height of [750, 1500, 2250]) {
    const cut = reader.cut(height, false, [[1, 0], [0, 1], [-1, 0], [0, -1]]);
    assert.equal(cut.outer.length, 1);
    assert.deepEqual(cut.flags, []);
    assert.ok(nclose(areaOf(cut.outer[0]!.points), 2_000_000, 4 * 3000 * allowed));
    cut.extremes!.forEach(({ point, reach }, k) => {
      assert.ok(nclose(reach, [1000, 2000, 0, 0][k]!, 4 * allowed), `${height} ${k}: ${reach}`);
      // The witness lies in the plane of the cut.
      assert.ok(nclose(point[0] * 0.6 + point[1] * 0.8, height, 4 * allowed));
    });
  }
});

test("a selection reads the capture as a separate capture would, and no coordinate again", (): void => {
  // Two tubes and a face between them whose corners belong to both.
  const left = tubeOver([[0, 0], [1, 0], [1, 1], [0, 1]]);
  const right = tubeOver([[3, 0], [4, 0], [4, 2], [3, 2]]);
  const values: number[] = [...left.positions, ...right.positions];
  const vertices: number = values.length / 3;
  let reads: number = 0;
  const mesh = {
    positions: new Proxy(values, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    }),
    indices: [...left.indices, ...right.indices.map((v) => v + 8), 2, 3, 8],
    coordinates: Array.from({ length: vertices }, (_, v) => [v < 8 ? 0 : 1, 0, 0]).flat(),
    owners: ["left", "right"],
  };
  const capture = AutoMovieGeometryMeshExtract.prepareUpright(mesh);
  const once: number = reads;
  assert.equal(once, 3 * vertices);
  const chosen: readonly (readonly string[])[] = [["left"], ["right"], ["left", "right"], []];
  const readers = chosen.map((names) => capture.select((owner) => names.includes(owner)));
  assert.equal(reads, once);
  const counts: number[][] = [];
  for (const height of [250, 500, 250]) {
    const selected = readers.map((reader) => reader.cut(height, true, [[1, 0], [0, 1]]));
    const whole = readers.map((reader) => reader.cut(height, false, [[1, 0]]));
    assert.equal(reads, once);
    counts.push(selected.map((cut) => cut.count));
    chosen.forEach((names, k) => {
      const separate = AutoMovieGeometryMeshExtract.prepareUpright(mesh, (owner) => names.includes(owner));
      assert.deepEqual([readers[k]!.floor, readers[k]!.crown], [separate.floor, separate.crown]);
      assert.deepEqual(selected[k], separate.cut(height, true, [[1, 0], [0, 1]]));
      assert.deepEqual(whole[k], separate.cut(height, false, [[1, 0]]));
    });
    // Each separate capture converts every coordinate again.
    assert.equal(reads, once + chosen.length * once);
    reads = once;
  }
  // Four posts and four diagonals a tube. The face between them shares one post
  // and adds the crossing of its own slanted edge.
  assert.deepEqual(counts, [[8, 8, 17, 0], [8, 8, 17, 0], [8, 8, 17, 0]]);
});

test("projectParallelSections matches outline across axes, splits quads on 0-2, bounds work on N and 2N cuts and refuses invalid inputs", (): void => {
  // Quad prism extruded along Z with slanted top face to distinguish diagonal 0-2 from 1-3.
  const vertices: number[] = [
    0, 0, 0,
    4, 0, 0,
    4, 3, 2,
    0, 3, 2,
    0, 0, 10,
    4, 0, 10,
    4, 3, 10,
    0, 3, 10,
  ];
  const quadFaces: number[][] = [
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7],
    [0, 3, 2, 1],
    [4, 5, 6, 7],
  ];
  const triIndices: number[] = quadFaces.flatMap((f) => [f[0]!, f[1]!, f[2]!, f[0]!, f[2]!, f[3]!]);
  const world: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [0, 0, 0],
    axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  };
  for (const [axis, cuts] of [[0, [1, 2, 3]], [1, [0.5, 1.5, 2.5]], [2, [1, 5, 8]]] as const) {
    const projected = AutoMovieGeometryMeshExtract.projectParallelSections(vertices, quadFaces, cuts, axis);
    const outlined = AutoMovieGeometryMeshExtract.outline(
      { positions: vertices, indices: triIndices },
      world,
      cuts,
      axis,
      { directions: [[1, 0], [-1, 0], [0, 1], [0, -1]] },
    );
    for (let i: number = 0; i < cuts.length; ++i) {
      const first = projected.firstAxis[i]!;
      const second = projected.secondAxis[i]!;
      const ext = outlined[i]!.extremes!;
      assert.ok(first.length >= 1 && second.length >= 1);
      assert.ok(nclose(first.at(-1)!.right, ext[0]!.reach, 1e-12));
      assert.ok(nclose(first[0]!.left, -ext[1]!.reach, 1e-12));
      assert.ok(nclose(second.at(-1)!.right, ext[2]!.reach, 1e-12));
      assert.ok(nclose(second[0]!.left, -ext[3]!.reach, 1e-12));
    }
  }

  // Work bound: disjoint Z triangles across N and 2N cuts read O(V + F) coordinates instead of O(F * C).
  for (const n of [32, 64] as const) {
    const pos: number[] = [];
    const faces: number[][] = [];
    for (let i: number = 0; i < n; ++i) {
      const z: number = 2 * i;
      pos.push(0, 0, z, 2, 1, z, 0, 2, z + 1);
      faces.push([3 * i, 3 * i + 1, 3 * i + 2]);
    }
    let reads: number = 0;
    const counted = new Proxy(pos, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const cuts = Array.from({ length: n }, (_, i: number) => 2 * i + 0.5);
    const result = AutoMovieGeometryMeshExtract.projectParallelSections(counted, faces, cuts, 2);
    assert.equal(result.firstAxis.length, n);
    assert.ok(reads <= 20 * n);
    reads = 0;
    const plain = { positions: counted, indices: faces.flat() };
    for (const [i, station] of cuts.entries()) {
      const [cut] = AutoMovieGeometryMeshExtract.outline(plain, world, [station], 2, {
        directions: [[1, 0], [-1, 0], [0, 1], [0, -1]],
      });
      const [right, left, top, bottom] = cut!.extremes!.map(({ reach }) => reach);
      assert.deepEqual(result.firstAxis[i], [{ left: left === 0 ? 0 : -left!, right }]);
      assert.deepEqual(result.secondAxis[i], [{ left: -bottom!, right: top }]);
    }
    assert.ok(reads > 20 * n);
  }

  // Refusals: non-ascending cuts, invalid face arity, out-of-bounds vertex index.
  assert.throws(() => AutoMovieGeometryMeshExtract.projectParallelSections(vertices, quadFaces, [2, 2], 2), RangeError);
  assert.throws(() => AutoMovieGeometryMeshExtract.projectParallelSections(vertices, [[0, 1]], [1], 2), RangeError);
  assert.throws(() => AutoMovieGeometryMeshExtract.projectParallelSections(vertices, [[0, 1, 99]], [1], 2), RangeError);
});

test("prepareOutline skips index build on single cut, handles extreme scale 1e160 and keeps edit/undo parity", (): void => {
  const world: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [0, 0, 0],
    axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  };
  const n: number = 32;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i < n; ++i) {
    const z: number = 2 * i;
    positions.push(0, 0, z, 2, 1, z, 0, 2, z + 1);
    indices.push(3 * i, 3 * i + 1, 3 * i + 2);
  }
  let indexReads: number = 0;
  const countedIndices = new Proxy(indices, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++indexReads;
      return Reflect.get(target, key, receiver);
    },
  });
  const singleReader = AutoMovieGeometryMeshExtract.prepareOutline(
    { positions, indices: countedIndices },
    world,
    2,
  );
  // Single cut scans directly with zero prepareSectionTriangles index build (1 pass = 3 * n reads).
  const one = singleReader([0.5])[0]!;
  assert.equal(one.count, 2);
  assert.equal(indexReads, 3 * n);
  // Second cut builds the interval index once (+3*n reads) and hits only the 1 crossing face (+3 reads).
  const second = singleReader([2.5])[0]!;
  assert.equal(second.count, 2);
  assert.equal(indexReads, 6 * n + 3);
  // Third cut reuses the retained interval index with zero rebuild (+3 reads only).
  const third = singleReader([4.5])[0]!;
  assert.equal(third.count, 2);
  assert.equal(indexReads, 6 * n + 6);

  // Edit -> undo parity against fresh prepareOutline.
  const editedPositions = positions.slice();
  editedPositions[3] = 5;
  const editedCut = AutoMovieGeometryMeshExtract.prepareOutline(
    { positions: editedPositions, indices },
    world,
    2,
  )([0.5], { directions: [[1, 0]] })[0]!;
  const origCut = AutoMovieGeometryMeshExtract.outline(
    { positions, indices },
    world,
    [0.5],
    2,
    { directions: [[1, 0]] },
  )[0]!;
  assert.notDeepEqual(editedCut, origCut);
  editedPositions[3] = positions[3]!;
  assert.deepEqual(
    AutoMovieGeometryMeshExtract.prepareOutline({ positions: editedPositions, indices }, world, 2)(
      [0.5],
      { directions: [[1, 0]] },
    )[0],
    origCut,
  );

  // Extreme coordinate scale 1e160 must not overflow triangle winding cross products.
  const s: number = 1e160;
  const bigBoxPos: number[] = [];
  for (let c: number = 0; c < 8; ++c)
    bigBoxPos.push((c & 1) * s, ((c >> 1) & 1) * s, ((c >> 2) & 1) * s);
  const bigBoxIdx: number[] = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0,
    4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
  ];
  const bigCut = AutoMovieGeometryMeshExtract.outline(
    { positions: bigBoxPos, indices: bigBoxIdx },
    world,
    [0.5 * s],
    2,
  )[0]!;
  assert.equal(bigCut.loops.length, 1);
  assert.equal(bigCut.loops[0]!.closed, true);
  assert.equal(bigCut.flags.length, 0);
});
