import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64, hypotBinary64, powBinary64, sinBinary64 } from "../../internal/binary64/binary64Operations";
import { AutoMovieGeometryPatchNetwork } from "./AutoMovieGeometryPatchNetwork";

function ring(counts: number[]): AutoMovieGeometryPatchNetwork.IInput {
  const n = counts.length;
  return {
    corners: counts.map((_, i) => ({
      position: [cosBinary64(2 * Math.PI * i / n), sinBinary64(2 * Math.PI * i / n), 0],
      weights: counts.map((_, j) => Number(i === j)),
    })),
    curves: counts.map((count, i) => ({ from: i, to: (i + 1) % n, count })),
    patches: [counts.map((_, curve) => ({ curve }))],
  };
}

function build(input: AutoMovieGeometryPatchNetwork.IInput): AutoMovieGeometryPatchNetwork.IMesh {
  const result = AutoMovieGeometryPatchNetwork.build(input);
  assert.ok(result.success, JSON.stringify(result));
  const mesh = result.value;
  const edges = new Map<string, number>();
  for (const face of mesh.faces) {
    assert.equal(face.length, 4);
    assert.equal(new Set(face).size, 4);
    face.forEach((a, i) => {
      assert.ok(mesh.vertices[a]);
      const b = face[(i + 1) % face.length]!;
      const key = [a, b].join("/");
      assert.ok(!edges.has(key));
      edges.set(key, 1);
    });
  }
  for (const point of mesh.vertices) {
    // These fixtures fit in the two-metre cube about the origin.
    assert.ok(point.position.every((coordinate) => Math.abs(coordinate) <= 1 + 1e-12));
    if (point.weights.length)
      assert.ok(Math.abs(point.weights.reduce((sum, value) => sum + value, 0) - 1) < 1e-12);
  }
  for (const [i, curve] of mesh.curves.entries()) {
    const count = input.curves[i]!.count + Number(mesh.raised.includes(i));
    assert.equal(curve.length, 1 + count * powBinary64(2, input.levels ?? 0));
    const users = input.patches.flat().filter((side) => side.curve === i);
    for (const { reverse } of users)
      for (let j = 1; j < curve.length; ++j) {
        const edge = [curve[j - 1]!, curve[j]!];
        assert.ok(edges.has((reverse ? edge.reverse() : edge).join("/")));
      }
  }
  return mesh;
}

test("unequal patch sides preserve every interval and share one normalized joint table", () => {
  for (const counts of [
    [3, 4, 7, 2, 6], [8, 1, 1], [1, 5, 1, 1], [1, 1, 3, 7], [4, 4, 1, 1],
    [2, 1, 1, 1, 1], [4, 3, 1, 1, 1], [8, 1, 1, 1, 1], [8, 3, 1, 1, 1],
    [3, 1, 1, 3, 1, 1], [3, 3, 1, 1, 1, 1], [5, 1, 1, 3, 1, 1], [7, 3, 1, 1, 1, 1],
    [4, 1, 1, 1, 1, 1, 1],
  ]) {
    const mesh = build(ring(counts));
    assert.deepEqual(mesh.raised, []);
    const rim = counts.reduce((a, b) => a + b, 0);
    assert.equal(mesh.faces.length, mesh.vertices.length - rim / 2 - 1);
    for (const vertex of mesh.vertices) {
      assert.equal(vertex.weights.length, counts.length);
      assert.equal(vertex.position[2], 0);
    }
  }
});

test("a saddle interpolates its centre and refines beyond two levels", () => {
  const input = ring([2, 2, 2, 2]);
  const corners: AutoMovieGeometryPatchNetwork.IPoint[] = input.corners.map(({ position: [x, y], weights }, i) =>
    ({ position: [x, y, i % 2 ? -1 : 1], weights }));
  const mesh = build({ ...input, corners });
  assert.equal(mesh.faces.length, 4);
  const centre = mesh.vertices.filter(({ kind }) => kind === "interior");
  assert.equal(centre.length, 1);
  assert.ok(centre[0]!.position.every((x) => Math.abs(x) < 1e-12));
  assert.ok(centre[0]!.weights.every((w) => Math.abs(w - 0.25) < 1e-12));
  assert.equal(build({ ...input, corners, levels: 3 }).faces.length, 4 * 64);
});

/** A closed belt of panels, meeting at one upper corner for a tent. */
function belt(tent: boolean): AutoMovieGeometryPatchNetwork.IInput {
  const base = ring([2, 2, 2, 2, 2, 2]);
  const top: AutoMovieGeometryPatchNetwork.IPoint[] = base.corners.slice(0, tent ? 1 : 6).map(({ position: [x, y], weights }) =>
    ({ position: [tent ? 0 : x / 2, tent ? 0 : y / 2, 1], weights }));
  const upright = base.curves.map((_, i) => ({ from: i, to: tent ? 6 : 6 + i, count: 2 }));
  const cap = tent ? [] : base.curves.map(({ from, to, count }) => ({ from: from + 6, to: to + 6, count }));
  return {
    corners: [...base.corners, ...top], curves: [...base.curves, ...upright, ...cap],
    patches: base.curves.map((_, i) => [
      { curve: i }, { curve: 6 + (i + 1) % 6 },
      ...(tent ? [] : [{ curve: 12 + i, reverse: true }]), { curve: 6 + i, reverse: true },
    ]),
  };
}

test("a tent of six panels and a torso retain their seams through refinement", () => {
  for (const tent of [true, false]) {
    const mesh = build({ ...belt(tent), levels: 1 });
    assert.equal(mesh.vertices.filter((p) => p.kind === "corner").length, tent ? 7 : 12);
  }
});

test("a free common seam changes once for two odd panels and fixed odd counts fail", () => {
  const input = belt(false);
  const curves = input.curves.map((side, i) => i === 6 ? { ...side, count: 3 } : side);
  assert.equal(AutoMovieGeometryPatchNetwork.build({ ...input, curves }).success, false);
  curves[6] = { ...curves[6]!, free: true };
  assert.deepEqual(build({ ...input, curves }).raised, [6]);
});

test("two held paths reach 0.60 and 0.85 metres together while conflicting lengths fail", () => {
  const input = belt(false);
  const holds = [0.60, 0.85].map((metres, i) => ({
    metres, path: Array.from({ length: i ? 5 : 6 }, (_, j) => ({ curve: j + i * 12 })),
  }));
  const mesh = build({ ...input, holds, levels: 1 });
  for (const { metres, path } of holds) assert.ok(Math.abs(lengthOf(mesh, path) - metres) <= 1e-9);
  assert.equal(AutoMovieGeometryPatchNetwork.build({ ...input, holds: [...holds, { ...holds[0]!, metres: 1 }] }).success, false);
});

/** Length of the chords along a path of sides that all run forwards. */
function lengthOf(mesh: AutoMovieGeometryPatchNetwork.IMesh, path: readonly { readonly curve: number }[]): number {
  let length = 0;
  for (const { curve } of path) {
    const ids = mesh.curves[curve]!;
    for (let i = 1; i < ids.length; ++i) {
      const a = mesh.vertices[ids[i - 1]!]!.position;
      const b = mesh.vertices[ids[i]!]!.position;
      length += hypotBinary64(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    }
  }
  return length;
}

test("held paths that cross at a corner reach both lengths", () => {
  const input = belt(false);
  // The belt is 6 round its lower rim. An upright and the side of the cap after it are 1.62 long.
  const holds = [
    { metres: 5.7, path: Array.from({ length: 6 }, (_, curve) => ({ curve })) },
    { metres: 1.55, path: [{ curve: 6 }, { curve: 12 }] },
  ];
  const mesh = build({ ...input, holds });
  for (const { metres, path } of holds) assert.ok(Math.abs(lengthOf(mesh, path) - metres) <= 1e-9);
});

test("a side beside a held path stays the curve of its own controls between the moved corners", () => {
  const base = belt(false);
  const curves = base.curves.map((side, i) => {
    if (i < 6 || i >= 12) return side;
    const [x, y] = base.corners[i - 6]!.position;
    return { ...side, count: 4, controls: [{ position: [0.8 * x, 0.8 * y, 0.5] as const, weights: base.corners[i - 6]!.weights }] };
  });
  // Half of its length shrinks the lower rim to half of its size about the axis.
  const holds = [{ metres: 3, path: Array.from({ length: 6 }, (_, curve) => ({ curve })) }];
  const mesh = build({ ...base, curves, holds });
  for (let i = 0; i < 6; ++i) {
    const [x, y] = base.corners[i]!.position;
    const [low, middle, high] = [[0.5 * x, 0.5 * y, 0], [0.8 * x, 0.8 * y, 0.5], [0.5 * x, 0.5 * y, 1]];
    mesh.curves[6 + i]!.forEach((id, j) => {
      const t = j / 4;
      mesh.vertices[id]!.position.forEach((v, a) => assert.ok(
        Math.abs(v - ((1 - t) * (1 - t) * low[a]! + 2 * t * (1 - t) * middle[a]! + t * t * high[a]!)) < 1e-12,
      ));
    });
  }
});

test("samples each shared seam curve once, skips hold solver when holds omitted, and preserves edit/undo parity", () => {
  const base = belt(false);
  let controlReads: number = 0;
  const countedCurves = base.curves.map((c) => {
    const mid: AutoMovieGeometryPatchNetwork.IPoint = {
      position: [
        0.5 * (base.corners[c.from]!.position[0] + base.corners[c.to]!.position[0]),
        0.5 * (base.corners[c.from]!.position[1] + base.corners[c.to]!.position[1]),
        0.5 * (base.corners[c.from]!.position[2] + base.corners[c.to]!.position[2]),
      ],
      weights: base.corners[c.from]!.weights,
    };
    const controls = [mid];
    return {
      ...c,
      get controls() {
        ++controlReads;
        return controls;
      },
    };
  });

  // Track hold-mode Int32Array(12) allocations from holdPatchLengths (zero when holds is omitted).
  const OrigI32 = globalThis.Int32Array;
  let holdModeAllocs: number = 0;
  globalThis.Int32Array = new Proxy(OrigI32, {
    construct(target, args) {
      if (args[0] === 12) ++holdModeAllocs;
      return Reflect.construct(target, args);
    },
  });
  let noHoldsMesh: AutoMovieGeometryPatchNetwork.IMesh;
  try {
    noHoldsMesh = build({ ...base, curves: countedCurves });
  } finally {
    globalThis.Int32Array = OrigI32;
  }
  // Each curve's controls are read once for validation and once for single-pass sampling (2 * curves.length,
  // independent of how many patches share each seam).
  assert.equal(controlReads, 2 * base.curves.length);
  assert.equal(holdModeAllocs, 0);

  // Positive control: adding a 12-vertex length hold runs holdPatchLengths and allocates mode buffers.
  holdModeAllocs = 0;
  globalThis.Int32Array = new Proxy(OrigI32, {
    construct(target, args) {
      if (args[0] === 12) ++holdModeAllocs;
      return Reflect.construct(target, args);
    },
  });
  try {
    build({
      ...base,
      holds: [{ metres: 0.6, path: Array.from({ length: 6 }, (_, j) => ({ curve: j })) }],
    });
  } finally {
    globalThis.Int32Array = OrigI32;
  }
  assert.equal(holdModeAllocs, 2);

  // Edit -> undo parity against fresh build.
  const editedCorners = base.corners.map((corner, i) =>
    i === 0 ? { ...corner, position: [corner.position[0] + 0.1, corner.position[1], corner.position[2]] as const } : corner,
  );
  const edited = AutoMovieGeometryPatchNetwork.build({ ...base, corners: editedCorners });
  assert.equal(edited.success, true);
  assert.notDeepEqual(edited.value.vertices, noHoldsMesh.vertices);
  const restored = AutoMovieGeometryPatchNetwork.build({ ...base, curves: countedCurves });
  assert.equal(restored.success, true);
  assert.deepEqual(restored.value, noHoldsMesh);
});
