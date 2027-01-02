import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryMeshFollow } from "../../index";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as Mesh from "../../skinning/AutoMovieGeometryMeshFollow";
import type { IMeshSurface } from "./IMeshSurface";
import { boxMeshSheet } from "./boxMeshSheet";
import { findMeshPlace } from "./findMeshPlace";
import { frameMeshFace } from "./frameMeshFace";
import { measureMeshFace } from "./measureMeshFace";
import { boxMeshFace } from "./operations/boxMeshFace";
import * as prepareMeshFollowModule from "./prepareMeshFollow";
import { prepareMeshReach } from "./prepareMeshReach";
import { prepareMeshSheet } from "./prepareMeshSheet";
import { spreadMeshSheet } from "./spreadMeshSheet";

const settings = { cell: 0.022, detour: 0.004, home: 0.05 };

function prepareMeshFollow(surface: IMeshSurface): ReturnType<typeof Mesh.prepare> {
  return Mesh.prepare(surface, undefined, undefined, settings);
}

/** Six equal triangles around the origin, outward along `+Z`. */
const hexagon: IMeshSurface = {
  positions: [0, 0, 0, ...[0, 1, 2, 3, 4, 5].flatMap((i) =>
    [AutoMovieGeometryMath.cos(i * Math.PI / 3), AutoMovieGeometryMath.sin(i * Math.PI / 3), 0])],
  indices: [0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1 + i, 1 + (i + 1) % 6]),
};

function follow(wearer: IMeshSurface, points: readonly number[]): Mesh.Follow {
  const prepared = prepareMeshFollow(wearer);
  assert.ok(prepared.success, prepared.success ? "" : JSON.stringify(prepared));
  const bound = prepared.value(points);
  assert.ok(bound.success, bound.success ? "" : JSON.stringify(bound));
  return bound.value;
}

function move(skin: readonly number[], run: Mesh.Follow, count: number): Float64Array {
  const out: Float64Array = new Float64Array(3 * count);
  run(skin, out);
  return out;
}

const points: readonly number[] = [
  0.1, 0.05, 0.02, 0.4, 0.1, 0.01, 0.3, -0.45, 0.03, 0.7, 0.3, 0.02, -0.7, 0.1, -0.01,
];

describe("mesh follow", () => {
  it("leaves every point in place on the neutral skin", () => {
    const out = move(Array.from(hexagon.positions), follow(hexagon, points), 5);
    for (const [i, value] of points.entries()) assert.ok(nclose(out[i]!, value, 1e-6));
  });

  it("carries the points through a rigid motion", () => {
    const turn = (p: ArrayLike<number>): number[] => Array.from({ length: p.length / 3 }, (_, i) =>
      [p[3 * i + 2]! + 3, p[3 * i]! - 1, p[3 * i + 1]! + 2]).flat();
    const out = move(turn(hexagon.positions), follow(hexagon, points), 5);
    for (const [i, value] of turn(points).entries()) assert.ok(nclose(out[i]!, value, 1e-6));
  });

  it("stretches along the skin and keeps the distance from it", () => {
    const wide = Array.from(hexagon.positions, (value) => 1.5 * value);
    const out = move(wide, follow(hexagon, points), 5);
    for (const [i, value] of points.entries())
      assert.ok(nclose(out[i]!, i % 3 === 2 ? value : 1.5 * value, 1e-6));
  });

  it("keeps layers over one another together on a bent skin", () => {
    const cone = Array.from(hexagon.positions, (value, i) => i > 2 && i % 3 === 2 ? -0.5 : value);
    // The middle layer stays in the middle, though the faces below turn apart.
    const out = move(cone, follow(hexagon, [0.003, 0.002, 0.004, 0.003, 0.002, 0.01, 0.003, 0.002, 0.016]), 3);
    for (const i of [0, 1, 2]) assert.ok(nclose(out[3 + i]!, (out[i]! + out[6 + i]!) / 2, 1e-12));
    const apart = AutoMovieGeometryMath.hypot(out[6]! - out[0]!, out[7]! - out[1]!, out[8]! - out[2]!);
    assert.ok(apart > 0.009 && apart <= 0.012, `${apart}`);
  });

  it("carries bound points across an edge of a bent skin without a step", () => {
    const bent = Array.from(hexagon.positions, (value, i) => i === 3 * 1 + 2 ? 0.6 : value);
    const at = (y: number): Float64Array => move(bent, follow(hexagon, [0.3, y, 0.05]), 1);
    const [above, below] = [at(1e-9), at(-1e-9)];
    for (const i of [0, 1, 2]) assert.ok(nclose(above[i]!, below[i]!, 1e-6));
  });

  it("keeps to its own wall where a cell reaches two", () => {
    // Two walls 10 mm apart that join in a floor 60 mm below.
    const profile = [[-0.005, 0.06], [-0.005, 0.03], [-0.005, 0], [0.005, 0], [0.005, 0.03], [0.005, 0.06]] as const;
    const wall = (part: number): number[] => profile.flatMap(([x, z], i) =>
      [0, 0.05].flatMap((y) => [i > 2 ? x + part : x, y, z]));
    const pit: IMeshSurface = {
      positions: wall(0),
      indices: [0, 2, 4, 6, 8].flatMap((i) => [i, i + 2, i + 3, i, i + 3, i + 1]),
    };
    const out = move(wall(0.3), follow(pit, [-0.004, 0.025, 0.05, 0.004, 0.025, 0.05]), 2);
    assert.ok(nclose(out[0]!, -0.004, 1e-9), `${out[0]}`);
    assert.ok(nclose(out[3]!, 0.304, 1e-9), `${out[3]}`);
  });

  it("carries bound points over a seam whose copies the indices name as one", () => {
    const split: IMeshSurface = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
      // Rows 3 and 5 are copies of the rows 1 and 2.
      indices: [0, 1, 2, 1, 4, 2],
    };
    // Lift the far corner: a point over the seam lies between both faces.
    const posed = Array.from(split.positions);
    posed[14] = 0.3;
    const height = (at: number): number => move(posed, follow(split, [at, at, 0]), 1)[2]!;
    assert.ok(height(0.5) >= 0 && height(0.5) < 0.3 * 0.022);
    assert.ok(height(0.6) > 0);
  });

  it("a collapsed support face preserves the offset on its surviving shared edge", () => {
    const rest = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0];
    const run = follow({ positions: rest, indices: [0, 1, 2, 2, 1, 3] },
      [0.11, 0.11, 0.022, 0.11, 0.11, 0.044]);
    const flat = [0.5, 0.5, 0, ...rest.slice(3)];
    const turn = (skin: number[]): number[] => skin.map((_, i) => skin[i - i % 3 + (i + 2) % 3]!);
    for (const skin of [rest, flat, turn(flat), turn(rest), turn(flat), flat, rest]) {
      const out = move(skin, run, 2);
      const axis = skin === flat || skin === rest ? 2 : 0;
      assert.ok(nclose(out[axis]!, 0.022, 1e-12));
      assert.ok(nclose(out[axis + 3]!, 0.044, 1e-12));
    }
  });

  it("refuses a folded-in third face and a face without area", () => {
    const third = prepareMeshFollow({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1],
      indices: [0, 1, 2, 1, 0, 3, 0, 1, 4],
    });
    assert.ok(!third.success);
    const flat = prepareMeshFollow({
      positions: [0, 0, 0, 1, 0, 0, 2, 0, 0], indices: [0, 1, 2],
    });
    assert.ok(flat.success);
    assert.ok(!flat.value([0.2, 0, 0.1]).success);
  });

  it("reuses the supplied hierarchy and reports original collapsed face ordinals", () => {
    const surface = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 0, 0, 0, 1, 2] };
    const sheet = Mesh.prepareSheet(surface.indices, 3);
    const root = Mesh.box(sheet, surface.positions);
    const prepared = Mesh.prepare(surface, sheet, root, settings);
    assert.ok(prepared.success);
    const bound = prepared.value([0, 0, 0.022], Uint32Array.of(0));
    assert.ok(bound.success);
    const faces: number[] = [];
    bound.value(new Float64Array(9), new Float64Array(3), (face) => faces.push(face));
    assert.deepEqual(faces, [1]);
    assert.equal(prepared.value([0, 0, 0], Uint32Array.of(1)).success, false);
    assert.equal(Mesh.prepare(surface, sheet, root, { ...settings, cell: 0 }).success, false);
  });

  it("Mesh.box.face reads each vertex coordinate once with no redundant passes (W56)", () => {
    const raw: number[] = [1, -2, 3, -4, 5, 0.5, 2, 1, -6];
    let posReads: number = 0;
    const tracked: number[] = new Proxy(raw, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++posReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const entry = Mesh.box.face([0, 1, 2], tracked, 0);
    assert.deepEqual(entry.low, [-4, -2, -6]);
    assert.deepEqual(entry.high, [2, 5, 3]);
    assert.deepEqual(entry.centre, [-1, 1.5, -1.5]);
    // Direct scalar reads touch each of the 9 coordinates once (old low+high .map read all 9 twice = 18).
    assert.equal(posReads, 9, `expected 9 coordinate reads, got ${posReads}`);
  });
});

it("the package exports all eight sheet operations and follows a literal triangle", () => {
  const api = AutoMovieGeometryMeshFollow;
  const names = ["box", "find", "frame", "local", "measure", "prepare", "prepareSheet", "spread"] as const;
  assert.deepEqual(Object.keys(api).sort(), names);
  for (const name of names) assert.equal(api[name], Mesh[name]);
  assert.deepEqual(names.map((name) => api[name]), [
    boxMeshSheet, findMeshPlace, frameMeshFace, Mesh.local, measureMeshFace,
    prepareMeshFollowModule.prepareMeshFollow, prepareMeshSheet, spreadMeshSheet,
  ]);
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const indices = [0, 1, 2];
  const surface: AutoMovieGeometryMeshFollow.ISurface = { positions, indices };
  const sheet: AutoMovieGeometryMeshFollow.ISheet = api.prepareSheet(indices, 3);
  const root = api.box(sheet, positions);
  assert.deepEqual(Object.keys(api.box), ["face"]);
  assert.equal(api.box.face, boxMeshFace);
  assert.equal(api.box.face.name, "boxMeshFace");
  assert.equal(api.box.face.length, 0);
  const entry: AutoMovieGeometryMeshFollow.IEntry = api.box.face(indices, positions, 0);
  assert.deepEqual(entry.low, [0, 0, 0]);
  assert.deepEqual(entry.high, [1, 1, 0]);
  const shares = new Float64Array(3);
  assert.equal(api.measure(indices, positions, 0, 0.25, 0.25, 2, shares), 4);
  assert.deepEqual([...shares], [0.5, 0.25, 0.25]);
  const point: AutoMovieGeometryMeshFollow.Vector = [0.25, 0.25, 2];
  const nearest: AutoMovieGeometryMeshFollow.IPlace | null = api.find(root, indices, positions, point);
  assert.deepEqual(nearest, {
    face: 0, shares: [0.5, 0.25, 0.25], distance: 4,
  });
  assert.equal(api.find(root, indices, positions, [0.25, 0.25, 2], 4), null);
  const binding: AutoMovieGeometryMeshFollow.IBind = {
    rows: [0, 1, 2], shares: nearest!.shares, offset: [0, -2, 0],
  };
  const frame = api.frame(positions, binding.rows);
  assert.ok(frame);
  assert.deepEqual([0, 1, 2].map((axis) => binding.rows.reduce((sum, row, index) =>
    sum + binding.shares[index]! * positions[3 * row + axis]! +
    binding.offset[index]! * frame[index]![axis]!, 0)), point);
  assert.deepEqual(frame.map((axis) => axis.map((v) => v + 0)), [[1, 0, 0], [0, 0, -1], [0, -1, 0]]);
  assert.equal(api.frame(positions, [0, 0, 2]), null);
  const visited: number[] = [];
  assert.equal(api.spread(sheet, positions, 0, [0, 0, 0], 1, (face) => {
    visited.push(face);
    return false;
  }), false);
  assert.deepEqual(visited, [0]);
  const prepared = api.prepare(surface, sheet, root, settings);
  assert.ok(prepared.success);
  const bound = prepared.value([0.25, 0.25, 0]);
  assert.ok(bound.success);
  const carry: AutoMovieGeometryMeshFollow.Follow = bound.value;
  const moved = move(positions.map((v, i) => i % 3 === 2 ? 1 : v), carry, 1);
  for (const [i, expected] of [0.25, 0.25, 1].entries())
    assert.ok(nclose(moved[i]!, expected, 1e-6));
  const exact = api.prepare(surface, sheet, root, { ...settings, cell: 0.03125 });
  assert.ok(exact.success);
  const corner = exact.value([0.25, 0.25, 0]);
  assert.ok(corner.success);
  assert.deepEqual([...move([0, 0, 1, 1, 0, 1, 0, 1, 1], corner.value, 1)], [0.25, 0.25, 1]);
});

it("public sheet calls retain source ordinals, choose the first tie and stop before the next projection", () => {
  const api = AutoMovieGeometryMeshFollow;
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0];
  const sheet = api.prepareSheet([0, 0, 1, 0, 1, 2, 1, 3, 2], 4);
  assert.deepEqual([...sheet.ordinals], [1, 2]);
  const root = api.box(sheet, positions);
  assert.deepEqual(api.find(root, sheet.indices, positions, [0.5, 0.5, 0]), {
    face: 0, distance: 0, shares: [0, 0.5, 0.5],
  });
  let probes = 0;
  const tracked = new Proxy(positions, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++probes;
      return Reflect.get(target, key, receiver);
    },
  });
  const seen: number[] = [];
  assert.ok(api.spread(sheet, tracked, 0, [0.5, 0.5, 0], 0, (face) => {
    seen.push(face);
    return true;
  }));
  assert.deepEqual(seen, [0]);
  assert.equal(probes, 0);
  seen.length = 0;
  assert.equal(api.spread(sheet, tracked, 0, [0.5, 0.5, 0], 0, (face) => {
    seen.push(face);
    return false;
  }), false);
  assert.deepEqual(seen, [0, 1]);
  assert.equal(probes, 9);
});

it("box.face keeps the midpoint of a finite remote plane inside its bounds", () => {
  for (const x of [Number.MAX_VALUE, -Number.MAX_VALUE, Number.MIN_VALUE]) {
    const entry = AutoMovieGeometryMeshFollow.box.face([0, 1, 2], [x, 0, 0, x, 1, 0, x, 0, 1], 0);
    assert.deepEqual(entry.centre, [x, 0.5, 0.5]);
  }
});

it("box retains finite centres on both sides of a remote hierarchy", () => {
  const x = Number.MAX_VALUE;
  const positions = [x, 0, 0, x, 1, 0, x, 0, 1, -x, 0, 0, -x, 1, 0, -x, 0, 1];
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet(Array.from({ length: 16 }, () => [0, 1, 2, 3, 4, 5]).flat(), 6);
  const root = api.box(sheet, positions);
  const seen: number[] = [];
  const visit = (node: typeof root): void => {
    if (node.type === "branch") {
      visit(node.left);
      visit(node.right);
    } else for (const entry of node.triangles) {
      assert.deepEqual(entry.centre, [entry.face % 2 ? -x : x, 0.5, 0.5]);
      seen.push(entry.face);
    }
  };
  visit(root);
  assert.deepEqual(seen.sort((a, b) => a - b), Array.from({ length: 32 }, (_, i) => i));
});

it("frame preserves the axes of a right triangle when its area leaves binary64 range", () => {
  for (const side of [1, 2 ** -540, 2 ** 540]) {
    const axes = AutoMovieGeometryMeshFollow.frame([0, 0, 0, side, 0, 0, 0, side, 0], [0, 1, 2]);
    assert.ok(axes);
    assert.deepEqual(axes.flat().map((v) => v === 0 ? 0 : v), [1, 0, 0, 0, 0, -1, 0, -1, 0]);
  }
});

it("measure preserves the interior witness when the squared gap rounds to zero or infinity", () => {
  for (const side of [1, 2 ** -540, 2 ** 540]) {
    const shares = new Float64Array(3);
    const distance = AutoMovieGeometryMeshFollow.measure(
      [0, 1, 2], [0, 0, 0, side, 0, 0, 0, side, 0], 0, side / 4, side / 4, side, shares,
    );
    assert.deepEqual([...shares], [0.5, 0.25, 0.25]);
    assert.equal(distance, side * side);
  }
});

it("find distinguishes a strict interior witness from a rounded unit cutoff", () => {
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet([0, 1, 2], 3);
  const positions = [0, 0, 0, -1, 0, 0, 0, -1, 0];
  const root = api.box(sheet, positions);
  const u = 2 ** -53;
  // For x = 1-u and y = x*2^-26, x²+y² = 1-3u²+2u³. At y = 2^-26 it is 1+u².
  for (const [x, y, inside] of [
    [1, 0, false], [1 - u, 2 ** -26, false], [1 - u, (1 - u) * 2 ** -26, true],
  ] as const) {
    const found = api.find(root, sheet.indices, positions, [x, y, 0], 1);
    assert.deepEqual(found?.shares ?? null, inside ? [1, 0, 0] : null);
  }
});

it("spread separates a closed ball from its double when both squared radii saturate", () => {
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet([0, 1, 2, 1, 3, 4], 5);
  for (const r of [1, 2 ** 540, 2 ** -540]) {
    const positions = [0, 0, 0, 2 * r, 0, 0, 0, r, 0, 2 * r, r, 0, 2 * r, 0, r];
    for (const radius of [2 * r, r, 2 * r]) {
      const visited: number[] = [];
      api.spread(sheet, positions, 0, [0, 0, 0], radius, (face) => {
        visited.push(face);
        return false;
      });
      assert.deepEqual(visited, radius === r ? [0] : [0, 1]);
    }
  }
});

it("prepareSheet keeps adjacent edge keys distinct across a skipped row and a third use", () => {
  const api = AutoMovieGeometryMeshFollow;
  const source = [0, 0, 1, 60, 61, 0, 60, 62, 1, 61, 60, 2];
  const sheet = api.prepareSheet(source, 64);
  assert.equal(sheet.nonmanifold, undefined);
  assert.deepEqual([...sheet.ordinals], [1, 2, 3]);
  assert.deepEqual([...sheet.free], [1, 1, 0, 1, 1, 1, 1, 1, 0]);
  assert.equal(api.prepareSheet([...source, 60, 61, 3], 64).nonmanifold, 4);
});

it("prepare separates a lattice average across a hinge from the exact hinge position", () => {
  const api = AutoMovieGeometryMeshFollow;
  const positions = [0.125, -0.25, 0, 0.125, 0.25, 0, -0.125, 0, 0, 0.375, 0, 0];
  const posed = [...positions.slice(0, 9), 0.125, 0, 0.25];
  const surface = { positions, indices: [0, 1, 2, 1, 0, 3] };
  const point = [0.125, 0, 0];
  const sheet = api.prepareSheet(surface.indices, 4);
  const root = api.box(sheet, positions);
  for (const cell of [0.125, 0.25, 0.125]) {
    const options = { cell, detour: 1, home: 1 };
    const prepared = api.prepare(surface, sheet, root, options);
    const fresh = api.prepare(surface, undefined, undefined, options);
    assert.ok(prepared.success && fresh.success);
    for (const bind of [prepared.value, fresh.value]) {
      for (const face of [0, 1]) {
        const held = bind(point, Uint32Array.of(face), [0]);
        assert.ok(held.success);
        for (const skin of [posed, positions, posed])
          assert.deepEqual([...move(skin, held.value, 1)], point);
      }
      const bound = bind(point);
      assert.ok(bound.success);
      assert.deepEqual([...move(positions, bound.value, 1)], point);
      // The coarse cell averages (0,0,0) and (1/8,0,1/8). The fine cell samples the fixed hinge.
      assert.deepEqual([...move(posed, bound.value, 1)], cell === 0.25 ? [0.0625, 0, 0.0625] : point);
      assert.deepEqual([...move(positions, bound.value, 1)], point);
    }
  }
});

it("prepare replays held and adjustable hinge seeds together before contact", () => {
  const positions = [0.125, -0.25, 0, 0.125, 0.25, 0, -0.125, 0, 0, 0.375, 0, 0];
  const posed = [...positions.slice(0, 9), 0.125, 0, 0.25];
  const prepared = AutoMovieGeometryMeshFollow.prepare(
    { positions, indices: [0, 1, 2, 1, 0, 3] }, undefined, undefined,
    { cell: 0.25, detour: 1, home: 1 },
  );
  assert.ok(prepared.success);
  const hinge = [0.125, 0, 0];
  const chart = [...hinge, ...hinge, ...hinge];
  const bound = prepared.value(chart, Uint32Array.of(0, 1, 1), [0, 2]);
  assert.ok(bound.success);
  const out = new Float64Array(chart.length);
  // The free seed averages the left corner and the raised right corner.
  const bent = [...hinge, 0.0625, 0, 0.0625, ...hinge];
  for (const skin of [posed, posed, positions, posed]) {
    const collapsed: number[] = [];
    bound.value(skin, out, (face) => collapsed.push(face));
    assert.deepEqual(collapsed, []);
    assert.deepEqual([...out], skin === positions ? chart : bent);
  }
});

it("bounds adjustable hinge seeds in output precision and preserves held anchors on replay", () => {
  const positions = [0.125, -0.25, 0, 0.125, 0.25, 0, -0.125, 0, 0, 0.375, 0, 0];
  const prepared = AutoMovieGeometryMeshFollow.prepare(
    { positions, indices: [0, 1, 2, 1, 0, 3] }, undefined, undefined,
    { cell: 0.25, detour: 1, home: 1 },
  );
  assert.ok(prepared.success);
  const bind = prepared.value;
  const hinge = [0.125, 0, 0];
  const points = [...hinge, ...hinge, ...hinge];
  const anchors = Uint32Array.of(0, 1, 1);
  const bent = (height: number) => [...positions.slice(0, 9), 0.125, 0, height];
  // The free point averages the origin and the right panel's midpoint.
  // At height 1/4 its L1 displacement is exactly 1/16 + 1/16.
  const average = [...hinge, 0.0625, 0, 0.0625, ...hinge];
  for (const limit of [undefined, 0, 0.125 - 2 ** -56, 0.125, 0.125 + 2 ** -55]) {
    const bound = bind(points, anchors, [2, 0], limit);
    assert.ok(bound.success);
    for (const out of [new Float32Array(9), new Float64Array(9)]) {
      for (const skin of [bent(0.25), positions, bent(0.25)]) {
        bound.value(skin, out);
        const direct = skin === positions || (limit !== undefined && limit < 0.125);
        assert.deepEqual([...out], direct ? points : average);
      }
    }
  }

  const rounded = bind(points, anchors, [0, 2], 0.125);
  assert.ok(rounded.success);
  const single = new Float32Array(9);
  // The extra 2^-30 at the seed disappears only in the Float32 output.
  const raised = bent(0.25 + 2 ** -28);
  rounded.value(raised, single);
  assert.deepEqual([...single], average);
  assert.deepEqual([...move(raised, rounded.value, 3)], points);

  const tiny = bind(points, anchors, [0, 2], 0.0625);
  assert.ok(tiny.success);
  // A positive 2^-62 in z would disappear in a nearest-rounded sum.
  assert.deepEqual([...move(bent(2 ** -60), tiny.value, 3)], points);

  const wide = bind(points, anchors, [0, 2], Number.MAX_VALUE);
  assert.ok(wide.success);
  const high = bent(2 ** 130);
  wide.value(high, single);
  assert.deepEqual([...single], points);
  assert.deepEqual([...move(high, wide.value, 3)], [...hinge, 0.0625, 0, 2 ** 128, ...hinge]);
});

it("refuses invalid seed budgets after anchors and carries an overflowing lattice ordinal directly", () => {
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const prepared = AutoMovieGeometryMeshFollow.prepare(
    { positions, indices: [0, 1, 2] }, undefined, undefined, { ...settings, cell: Number.MIN_VALUE },
  );
  assert.ok(prepared.success);
  const bind = prepared.value;
  const point = [0.25, 0.25, 0];
  for (const limit of [-1, NaN, Infinity, -Infinity]) {
    for (const face of [1, 0]) {
      const result = bind(point, Uint32Array.of(face), [], limit);
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error) => error.path), [face ? "anchors[0]" : "maxSeedError"]);
    }
  }
  const bound = bind(point, undefined, [], 0.01);
  assert.ok(bound.success);
  assert.deepEqual([...move([0, 0, 1, 1, 0, 1, 0, 1, 1], bound.value, 1)], [0.25, 0.25, 1]);
});

it("find orders competing witnesses whose squared gaps round to the same value", () => {
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet([0, 1, 2, 3, 4, 5], 6);
  const triangle = (y: number) => [1, y, 0, 1, y + 1, 0, 1, y, 1];
  for (const offset of [0, 2 ** -30, 0]) {
    const positions = [...triangle(offset), ...triangle(0)];
    const root = api.box(sheet, positions);
    // The first vertex is nearest on each face. Their squared gaps are 1 + offset² and 1.
    const shares = new Float64Array(3);
    for (const face of [0, 1]) {
      assert.equal(api.measure(sheet.indices, positions, face, 0, 0, 0, shares), 1);
      assert.deepEqual([...shares], [1, 0, 0]);
    }
    assert.equal(api.find(root, sheet.indices, positions, [0, 0, 0])?.face, offset === 0 ? 0 : 1);
  }
});

it("find resolves unequal offsets before breaking a rounded gap tie by ordinal", () => {
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet([0, 1, 2, 3, 4, 5], 6);
  const offsets = Float64Array.of(1, 0);
  for (const y of [0, 2 ** -30, 0]) {
    // sqrt(4 + y²) - 1 is strictly larger than 1 for nonzero y.
    const positions = [2, y, 0, 2, 1, 0, 2, y, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1];
    const root = api.box(sheet, positions);
    const found = api.find(root, sheet.indices, positions, [0, 0, 0], Infinity, offsets, 1);
    assert.deepEqual(found, { face: y === 0 ? 0 : 1, shares: [1, 0, 0], distance: y === 0 ? 4 : 1 });
    assert.equal(api.find(root, sheet.indices, positions, [0, 0, 0], 4, offsets, 1)?.face, 1);
  }
});

it("find orders distinct faces even when both squared distances saturate", () => {
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet([0, 1, 2, 3, 4, 5], 6);
  for (const r of [2 ** 540, 2 ** -540]) {
    const triangle = (x: number) => [x, 0, 0, x, r, 0, x, 0, r];
    for (const first of [r, 2 * r, r]) {
      const positions = [...triangle(first), ...triangle(r)];
      const root = api.box(sheet, positions);
      assert.deepEqual(api.find(root, sheet.indices, positions, [0, 0, 0]), {
        face: first === r ? 0 : 1, shares: [1, 0, 0], distance: r * r,
      });
    }
  }
});

it("connected reach keeps the limiting face when a path returns inside the ball", () => {
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet([0, 1, 2, 1, 3, 4, 4, 5, 6], 7);
  for (const r of [1, 2 ** 540, 2 ** -540]) {
    const positions = [0, 0, 0, 2 * r, 0, 0, 0, r, 0, 2 * r, r, 0, 2 * r, 0, r, 0, 0, 0, 0, r, 0];
    const fresh = () => prepareMeshReach(sheet, positions, 0, [0, 0, 0]);
    const reach = fresh();
    for (const radius of [r, 2 * r, r, 2 * r]) {
      const expected = radius === r ? [0] : [0, 1, 2];
      assert.equal(reach.includes(2, radius), radius !== r);
      assert.deepEqual(reach.within(radius), expected);
      assert.deepEqual(fresh().within(radius), expected);
      const seen: number[] = [];
      api.spread(sheet, positions, 0, [0, 0, 0], radius, (face) => {
        seen.push(face);
        return false;
      });
      assert.deepEqual(seen, expected);
    }
  }
});

it("measure preserves the folded witness while find distinguishes it from the shared edge", () => {
  const api = AutoMovieGeometryMeshFollow;
  for (const s of [0, 2 ** -28, 0]) {
    const positions = [1, 0, -1, 1, 0, 1, 1, -1, 0, 1 - s, 1, 0];
    for (const reversed of [false, true]) {
      const sheet = api.prepareSheet(reversed ? [1, 0, 3, 0, 1, 2] : [0, 1, 2, 1, 0, 3], 4);
      const root = api.box(sheet, positions);
      const folded = reversed ? 0 : 1;
      // Projecting onto x + s*y = 1 gives y = s/(1+s²) and square 1/(1+s²).
      // At 2^-28 they round to s and 1, while the flat side ends at y = 0.
      const shares = new Float64Array(3);
      for (const face of [0, 1]) {
        const y = face === folded ? s : 0;
        assert.equal(api.measure(sheet.indices, positions, face, 0, 0, 0, shares), 1);
        assert.deepEqual([...shares], [(1 - y) / 2, (1 - y) / 2, y]);
      }
      const winner = { face: s ? folded : 0, distance: 1, shares: [(1 - s) / 2, (1 - s) / 2, s] };
      for (const start of [0, 1]) {
        const marks = new Uint32Array(2);
        for (const stamp of [1, 2])
          assert.deepEqual(api.local(sheet, positions, start, [0, 0, 0], marks, stamp), winner);
      }
      assert.deepEqual(api.find(root, sheet.indices, positions, [0, 0, 0]), winner);
      assert.deepEqual(api.find(root, sheet.indices, positions, [0, 0, 0], 1), s ? winner : null);
    }
  }
});

it("frame recovers a cancelled minor and reverses its sign with the winding", () => {
  const api = AutoMovieGeometryMeshFollow;
  const e = Number.EPSILON;
  // AC cross AB has z = 1 - (1-e)(1+e) = e², although the product rounds to one.
  const positions = [0, 0, 0, 1 + e, 1, 0, 1, 1 - e, 0];
  assert.equal(api.frame(positions, [0, 1, 2])?.[1][2], 1);
  assert.equal(api.frame(positions, [0, 2, 1])?.[1][2], -1);
  assert.equal(api.frame([0, 0, 0, 1, 1, 0, 2, 2, 0], [0, 1, 2]), null);
  const m = Number.MAX_VALUE;
  const axes = api.frame([-m, 0, 0, m, 0, 0, -m, 1, 0], [0, 1, 2]);
  assert.ok(axes);
  assert.deepEqual(axes.flat().map((v) => v === 0 ? 0 : v), [1, 0, 0, 0, 0, -1, 0, -1, 0]);
});

it("find retains a branch whose lower bound rounds up to the exclusive cutoff", () => {
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet(Array.from({ length: 75 }, (_, i) => i), 75);
  const x = 1 - 2 ** -53;
  for (const y of [x * 2 ** -26, 2 ** -26, x * 2 ** -26]) {
    const positions = Array.from({ length: 25 }, (_, i) => {
      const plane = i === 24 ? x : i < 12 ? -10 - i : 10 + i;
      return [plane, y, 0, plane, y + 1, 0, plane, y, 1];
    }).flat();
    const root = api.box(sheet, positions);
    assert.equal(root.type, "branch");
    // The nearest vertex of the last triangle alone can lie within the unit sphere.
    // With u = 2^-53, its squared gap is 1-3u²+2u³ or 1+u² respectively.
    const found = api.find(root, sheet.indices, positions, [0, 0, 0], 1);
    assert.deepEqual(found, y === 2 ** -26 ? null : { face: 24, distance: 1, shares: [1, 0, 0] });
  }
});

it("spread separates a unit boundary from a transverse excess lost in the rounded square", () => {
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet([0, 1, 2, 1, 3, 4], 5);
  for (const y of [0, 2 ** -30, 0]) {
    // The neighbour starts at (1,y,0) and extends only along positive X and Z.
    const positions = [0, 0, 0, 1, y, 0, 0, 1, 0, 2, y, 0, 1, y, 1];
    const seen: number[] = [];
    assert.equal(api.spread(sheet, positions, 0, [0, 0, 0], 1, (face) => {
      seen.push(face);
      return false;
    }), false);
    assert.deepEqual(seen, y === 0 ? [0, 1] : [0]);
  }
});

it("a finite lattice node follows a rigid translation even when its ordinal overflows", () => {
  const api = AutoMovieGeometryMeshFollow;
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const skin = { positions, indices: [0, 1, 2] };
  const point = [0.25, 0.25, 0];
  const translated = [0, 0, 1, 1, 0, 1, 0, 1, 1];
  // Both coordinates are integer multiples of each spacing. The finest
  // grid has ordinal 2^1072, but the node itself is exactly representable.
  for (const cell of [0.25, 2 ** -1022, Number.MIN_VALUE, 0.25]) {
    const prepared = api.prepare(skin, undefined, undefined, { ...settings, cell });
    assert.ok(prepared.success);
    const bound = prepared.value(point);
    assert.ok(bound.success);
    assert.deepEqual([...move(positions, bound.value, 1)], point);
    assert.deepEqual([...move(translated, bound.value, 1)], [0.25, 0.25, 1]);
    assert.deepEqual([...move(positions, bound.value, 1)], point);
  }
});

it("local respects offset ties and find excludes a watch boundary before comparing offsets", () => {
  const api = AutoMovieGeometryMeshFollow;
  // Triangles meet at a vertex and project to heights 1 and 2.
  // The second lies on z=2, the first on x=1, sharing (1,0,2).
  const positions = [1, 0, 2, 1, -1, -2, 1, 1, -2, -1, 1, 2, -1, -1, 2];
  for (const reverse of [false, true]) {
    const sheet = api.prepareSheet(reverse ? [0, 4, 3, 0, 2, 1] : [0, 1, 2, 0, 3, 4], 5);
    const root = api.box(sheet, positions);
    const near = reverse ? 1 : 0;
    for (const offset of [1, 1 + Number.EPSILON, 1 - Number.EPSILON, 1]) {
      const offsets = Float64Array.from(reverse ? [offset, 0] : [0, offset]);
      const winner = offset === 1 ? 0 : offset > 1 ? 1 - near : near;
      for (const start of [0, 1])
        assert.equal(api.local(sheet, positions, start, [0, 0, 0], new Uint32Array(2), 1, offsets).face, winner);
      const find = (radius: number) => api.find(root, sheet.indices, positions,
        [0, 0, 0], Infinity, offsets, 2, 0, radius)?.face;
      assert.equal(find(2), near);
      assert.equal(find(2 + 2 * Number.EPSILON), winner);
      assert.equal(find(1), undefined);
    }
  }
});

it("held endpoints retain their frame offset through collapse and replay beside a lattice point", () => {
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const prepared = Mesh.prepare({ positions, indices: [0, 0, 0, 0, 1, 2] },
    undefined, undefined, { ...settings, cell: 0.25 });
  assert.ok(prepared.success);
  const bound = prepared.value([-0, 0, 0.25, 0.25, 0.25, 0, 0.5, 0, -0.25],
    Uint32Array.of(0, 0, 0), [2, 0]);
  assert.ok(bound.success);
  const posed = [0, 0, 0, 1, 0, 0, 0, 0, 1];
  const expected = [0, -0.25, 0, 0.25, 0, 0.25, 0.5, 0.25, 0];
  assert.deepEqual([...move(posed, bound.value, 3)], expected);
  const faces: number[] = [];
  const out = new Float64Array(9);
  bound.value(new Float64Array(9), out, (face) => faces.push(face));
  assert.deepEqual(faces, [1]);
  assert.deepEqual([...out], [0, 0, 0.25, 0, 0, 0, 0, 0, -0.25]);
  assert.deepEqual([...move(posed, bound.value, 3)], expected);
});

it("find compares the unsquared watch before an outer face can win on thickness", () => {
  const api = AutoMovieGeometryMeshFollow;
  const sheet = api.prepareSheet([0, 1, 2, 3, 4, 5], 6);
  const h = 1 + Number.EPSILON;
  const plane = (z: number) => [-1, -1, z, 1, -1, z, 0, 1, z];
  // All three distances to the first face round to h. Its offset wins
  // only on the inside, even with the outward square supplied by Physics.
  for (const sign of [1, -1]) for (const d of [2 ** -55, 0, -(2 ** -55), 2 ** -55]) {
    const positions = [...plane(sign * d), ...plane(sign * 0.5)];
    const root = api.box(sheet, positions);
    const found = api.find(root, sheet.indices, positions, [0, 0, sign * h],
      1 + 3 * Number.EPSILON, Float64Array.of(0.75, 0), 0.75, 0, h);
    assert.equal(found?.face, d > 0 ? 0 : 1);
    assert.deepEqual(found?.shares, [0.25, 0.25, 0.5]);
  }
});
