import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeLocalFrame, AutoMovieArchetypePart, AutoMovieArchetypeSketch } from "../../index";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

type Form = IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IForm, never>;

const detailed = (form: Form) => AutoMovieArchetypePart.use(
  AutoMovieArchetypePart.leaf({
    element: {
      color: "#bd9c73",
      roughness: 0.6,
      material: "wood",
      shape: { type: "box", width: 1, height: 1, depth: 1 },
      weight: { type: "measured", kg: 3 },
    },
    ports: {
      top: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0.5, 0], []), "support"),
    },
    drawing: form,
  }),
  { detail: "high" },
);

function surface(form: Form) {
  const fixture = openPartFixture({ wood: detailed(form) });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "wood" },
        { type: "scene" },
      ),
    );
    const { geometry } = scene.parts[0]!;
    assert.ok(geometry.type === "mesh");
    const mesh = geometry.mesh;
    const topology = AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(mesh);
    assert.equal(topology.boundaryEdges, 0);
    assert.equal(topology.nonManifoldEdges, 0);
    const points: [number, number, number][] = [];
    const p = mesh.positions;
    for (let i = 0; i < p.length; i += 3) points.push([p[i]!, p[i + 1]!, p[i + 2]!]);
    const has = (x: number, y: number, z: number) =>
      points.some(([a, b, c]) => Math.hypot(x - a, y - b, z - c) < 1e-9);
    return { points, has, mesh, volume: topology.volume };
  } finally {
    fixture.close();
  }
}

function refuses(form: Form, reason: RegExp): void {
  const fixture = openPartFixture({ wood: detailed(form) });
  try {
    const result = fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "wood" },
      { type: "scene" },
    );
    assert.equal(result.success, false, form.type);
    assert.match(JSON.stringify(result.errors), reason);
  } finally {
    fixture.close();
  }
}

test("a single knot closes the pointed end of a loft", () => {
  const tip = AutoMovieArchetypeSketch.section(0.6, [{ point: [0, 0] }]);
  assert.deepEqual(tip, { station: 0.6, outline: [{ point: [0, 0] }] });
  const { points, volume } = surface(AutoMovieArchetypeSketch.loft([
    AutoMovieArchetypeSketch.section(0, [{ corner: true, point: [-0.2, -0.2] }, { corner: true, point: [0.2, -0.2] },
      { corner: true, point: [0.2, 0.2] }, { corner: true, point: [-0.2, 0.2] }]),
    tip,
  ]));
  const peak = points.filter(([, y]) => Math.abs(y - 0.6) < 1e-9);
  assert.ok(peak.length > 0);
  for (const [x, , z] of peak) assert.ok(Math.hypot(x, z) < 1e-9);
  assert.ok(Math.abs(volume - 0.4 * 0.4 * 0.6 / 3) < 1e-9, String(volume));
});

test("a sweep follows the size at either end and refuses a collapsed spine", () => {
  const station = (at: number, half: number) => ({
    at, section: { type: "polygon" as const, points: [
      { x: -half, y: -half }, { x: half, y: -half }, { x: 0, y: half },
    ] },
  });
  const form = (length: number) => AutoMovieArchetypeSketch.sweep({
    correspondence: "parameter",
    spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: length, z: 0 }], normal: { x: 1, y: 0, z: 0 } },
    stations: [station(0, 0.2), station(1, 0.1)],
  });
  const sweep = form(1);
  assert.equal(sweep.type, "sweep");
  assert.deepEqual(sweep.sweep.stations, [station(0, 0.2), station(1, 0.1)]);
  const { points } = surface(sweep);
  for (const [end, size] of [[0, 0.2], [1, 0.1]] as const) {
    const xs = points.filter(([, y]) => Math.abs(y - end) < 1e-9).map(([x]) => x);
    assert.ok(Math.abs(Math.max(...xs) - size) < 1e-9 && Math.abs(Math.min(...xs) + size) < 1e-9);
  }
  refuses(form(0), /spine|coincident|distinct/i);
});

test("a quarter revolution closes on its two radial faces", () => {
  const profile = [{ x: 0.25, y: 0 }, { x: 0.25, y: 0.6 }];
  const complete = AutoMovieArchetypeSketch.revolve(profile);
  const segment = AutoMovieArchetypeSketch.revolve(profile, { from: 0, to: 90 });
  assert.deepEqual(complete, { type: "revolve", profile });
  assert.deepEqual(segment, { type: "revolve", profile, arc: { from: 0, to: 90 } });
  const full = surface(complete);
  const quarter = surface(segment);
  for (const y of [0, 0.6]) {
    assert.ok(quarter.has(0.25, y, 0));
    assert.ok(quarter.has(0, y, 0.25));
  }
  assert.ok(quarter.points.every(([x, , z]) => x >= -1e-9 && z >= -1e-9));
  assert.ok(full.points.some(([x, , z]) => x < -0.1 && z < -0.1));
  assert.ok(Math.abs(quarter.volume / full.volume - 0.25) < 0.002);
});

test("a bevel cuts equal distances from all twelve edges", () => {
  for (const width of [0.4, 0.8])
    for (const inset of [0.01, 0.04]) {
      const form = AutoMovieArchetypeSketch.bevel({ width, height: 0.6, depth: 0.2, inset });
      assert.deepEqual(form, { type: "bevel", width, height: 0.6, depth: 0.2, inset });
      const { points, has } = surface(form);
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          for (const z of [-1, 1]) {
            assert.ok(has(x * width / 2, y * (0.3 - inset), z * (0.1 - inset)));
            assert.ok(has(x * (width / 2 - inset), y * 0.3, z * (0.1 - inset)));
            assert.ok(has(x * (width / 2 - inset), y * (0.3 - inset), z * 0.1));
          }
      assert.equal(new Set(points.map((p) => p.join(","))).size, 24);
    }
});

test("a block padded along Z keeps its crown within the stated length", () => {
  const size = { width: 0.4, height: 0.2, depth: 0.6, along: "z" as const, round: 0.02, crown: 0.04 };
  const form = AutoMovieArchetypeSketch.padded(size);
  assert.deepEqual(form, { type: "padded", ...size });
  const { points } = surface(form);
  const span = (z: number) =>
    Math.max(...points.filter((p) => Math.abs(p[2] - z) < 1e-9).map(([x]) => Math.abs(x)));
  assert.ok(Math.abs(span(-0.3) - 0.18) < 1e-9);
  assert.ok(Math.abs(span(0.26) - 0.18) < 1e-9);
  assert.ok(span(0.3) >= 0 && span(0.3) < 0.01);
  refuses(AutoMovieArchetypeSketch.padded({ ...size, round: 0.11 }), /rims|corners|radius/i);
  refuses(AutoMovieArchetypeSketch.padded({ ...size, crown: 0.58 }), /crown/i);
});

test("a tube cuts a sharp mitre by default and rejects impossible runs", () => {
  const first = { toward: { x: 0, y: 1, z: 0 }, length: 0.4 };
  const last = { toward: { x: 1, y: 0, z: 0 }, length: 0.3 };
  const bend = { start: { x: 0, y: 0, z: 0 }, radius: 0.02, runs: [first, last] };
  const form = AutoMovieArchetypeSketch.tube(bend);
  assert.deepEqual(form, { type: "tube", ...bend });
  const { points } = surface(form);
  const joint = points.filter(([x, y]) => Math.abs(x + y - 0.4) < 1e-9);
  assert.ok(joint.length >= 4);
  for (const [x, , z] of joint) assert.ok(Math.abs(Math.hypot(x, z) - 0.02) < 1e-9);
  const vertical = (y: number) => ({ ...last, toward: { x: 0, y, z: 0 } });
  refuses(AutoMovieArchetypeSketch.tube({ ...bend, runs: [first, vertical(2)] }), /unit direction/i);
  refuses(AutoMovieArchetypeSketch.tube({ ...bend, runs: [first, vertical(-1)] }), /reverse/i);
  refuses(AutoMovieArchetypeSketch.tube({ ...bend, setback: 0.35 }), /setback/i);
});

const tetrahedron: IAutoMovieMesh = {
  positions: [0, 0, 0, 0.3, 0, 0, 0, 0.2, 0, 0, 0, 0.1],
  indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3], normals: null, uvs: null, skin: null,
};

test("a group offsets each body before turning its local reach", () => {
  const form = AutoMovieArchetypeSketch.mesh(tetrahedron);
  const bodies = [
    { form, offset: { x: 1 }, turn: { z: 90 }, reach: { x: 0.4 } },
    { form, offset: { y: -1 }, turn: { x: -90 }, reach: { y: 0.5 } },
  ];
  const group = AutoMovieArchetypeSketch.group(bodies);
  assert.deepEqual(group, { type: "group", bodies });
  const { has } = surface(group);
  assert.ok(has(1, 0.4, 0) && has(1, 0.7, 0) && has(0.8, 0.4, 0));
  assert.ok(has(0, -1, -0.5) && has(0, -1, -0.7) && has(0, -0.9, -0.5));
});

test("a supplied mesh preserves its vertices and winding and reports a missing vertex", () => {
  const form = AutoMovieArchetypeSketch.mesh(tetrahedron);
  assert.deepEqual(form, { type: "mesh", mesh: tetrahedron });
  const { mesh } = surface(form);
  assert.deepEqual(Array.from(mesh.positions), tetrahedron.positions);
  assert.deepEqual(Array.from(mesh.indices!), tetrahedron.indices);
  refuses(AutoMovieArchetypeSketch.mesh({ ...tetrahedron, indices: [0, 2, 4] }), /index|indices|vertex/i);
});
