import type {
  IAutoMovieKeyedChain,
  IAutoMovieModelShapeExtrusion,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { readCourse } from "../model-form/readCourse";

test("keeps its frame through an inflection on a hollow branch", () => {
  const along = { pieces: [{ radius: 0.03, turn: 45 }, { radius: 0.03, turn: -45 }] };
  const line = readCourse({ along });
  const a = line.pieces[0]!.at(1);
  const b = line.pieces[1]!.at(0);
  assert.deepEqual(a.centre, b.centre);
  for (const corner of [{ x: 0.01, y: 0 }, { x: 0, y: 0.01 }])
    assert.deepEqual(a.locate(corner), b.locate(corner));
  for (const segments of [4, 8]) {
    const read = (radius: number) => AutoMovieGeometryModel.buildForms({
      physical: true,
      shape: {
        type: "extrusion", course: { along, segments }, wall: { thickness: 0.002 },
        outer: Array.from({ length: 8 }, (_, i) => ({
          x: radius * Math.cos(Math.PI * i / 4), y: radius * Math.sin(Math.PI * i / 4),
        })),
      },
    });
    const branch = read(0.01);
    assert.ok(branch.success && branch.value.length > 0);
    const tight = read(0.035);
    assert.ok(!tight.success && tight.value?.length);
    assert.deepEqual(tight.errors.map((error) => error.segments), [["course"]]);
    const finding = /itself ([\d.e+-]+) m along.*less than ([\d.e+-]+) times/.exec(tight.errors[0]!.reason);
    assert.ok(finding);
    const distance = Number(finding[1]);
    assert.ok(distance >= 0 && distance < 0.03 * Math.PI / 2);
    assert.ok(Math.abs(Number(finding[2]) - 30 / 35) < 1e-12);
    const restored = read(0.01);
    assert.ok(restored.success);
    assert.equal(restored.value.length, branch.value.length);
    assert.deepEqual(restored.value.map((form) => form.volume), branch.value.map((form) => form.volume));
  }
});

function square(prefix: string, r: number, shift: number = 0): IAutoMovieKeyedChain {
  const corners = [{ x: -r, y: -r }, { x: r, y: -r }, { x: r, y: r }, { x: -r, y: r }];
  return {
    closed: true,
    start: corners[shift]!,
    segments: corners.map((_, i) => ({
      type: "line",
      key: prefix + ((i + shift) % 4),
      to: corners[(i + shift + 1) % 4]!,
    })),
  };
}

function keyedCourse(id: string, bore: number = 0.01, shift: number = 0): IAutoMovieModelShapeExtrusion {
  return {
    type: "extrusion",
    course: { along: { pieces: [{ length: 0.1 }, { length: 0.2 }] } },
    outer: [],
    keyedOuter: square("rim" + id, 0.04, shift),
    keyedHoles: [square("bore" + id, bore, shift)],
    paintZones: [
      { id: "blue" + id, segment: "rim" + id + "0", color: "#0000ff" },
      { id: "red" + id, segment: "bore" + id + "2", color: "#ff0000" },
    ],
  };
}

test("keyed course keeps the bore and binds only exterior triangles across edits", () => {
  for (const [bore, shift] of [[0.01, 0], [0.01, 1], [0.02, 1], [0.01, 0]] as const) {
    const shape = keyedCourse("", bore, shift);
    const built = AutoMovieGeometryModel.buildForms({ shape, physical: true });
    if (!built.success) assert.fail(JSON.stringify(built.errors));
    const volume = built.value.reduce((sum, form) => sum + form.volume, 0);
    assert.ok(Math.abs(volume - 0.3 * (0.08 ** 2 - (2 * bore) ** 2)) < 1e-12);
    const counts = new Map<string, number>();
    for (const form of built.value) {
      assert.equal(form.geometry.type, "mesh");
      const { indices, positions } = form.geometry.mesh;
      assert.ok(indices);
      for (const group of form.faceGroups ?? []) {
        counts.set(group.face, (counts.get(group.face) ?? 0) + group.count);
        assert.equal(group.start % 3, 0);
        assert.equal(group.count % 3, 0);
        assert.ok(group.start + group.count <= indices.length);
        if (group.zoneId) {
          const red = group.zoneId === "red";
          assert.equal(group.face, red ? "bore2" : "rim0");
          assert.equal(group.color, red ? "#ff0000" : "#0000ff");
          for (const index of indices.slice(group.start, group.start + group.count))
            assert.equal(positions[3 * index + 1], red ? bore : -0.04);
        } else assert.ok(group.face !== "bore2" && group.face !== "rim0");
      }
    }
    assert.equal(counts.size, 10);
    for (const cap of ["front", "back"]) assert.equal(counts.get(cap), 24);
    for (const prefix of ["rim", "bore"])
      for (let i = 0; i < 4; ++i) assert.equal(counts.get(prefix + i), 12);
  }
});

test("keyed course overrides a legacy outline and reports stale or ambiguous keys", () => {
  const shape = {
    ...keyedCourse(""),
    outer: [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }],
  };
  const built = AutoMovieGeometryModel.buildForms({ shape, physical: true });
  assert.ok(built.success);
  assert.ok(Math.abs(built.value.reduce((sum, form) => sum + form.volume, 0) - 0.0018) < 1e-12);
  for (const change of [
    { keyedHoles: [square("rim", 0.01)] },
    { paintZones: [{ id: "gone", segment: "missing", color: "#aaaaaa" }] },
  ]) {
    const bad = AutoMovieGeometryModel.buildForms({ shape: { ...shape, ...change }, physical: true });
    assert.ok(!bad.success && bad.value?.length);
    assert.ok(bad.errors.some((e) => e.segments.includes("paintZones") || e.segments.includes("keyedHoles")));
  }
});

test("keyed course follows the same painted bore through a turn and a taper", () => {
  const shape = keyedCourse("");
  const built = AutoMovieGeometryModel.buildForms({
    physical: true,
    shape: {
      ...shape,
      course: {
        along: { pieces: [{ radius: 0.3, turn: 45 }, { radius: 0.3, turn: -45 }] },
        segments: 4,
        stations: [{ at: 0, scale: 1 }, { at: 2, scale: 1.5 }],
      },
    },
  });
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  const groups = built.value.flatMap((form) => form.faceGroups ?? []);
  for (const zone of ["red", "blue"])
    assert.equal(groups.filter((g) => g.zoneId === zone).reduce((n, g) => n + g.count, 0), 8 * 6);
});

test("keyed course shares geometry across renamed uses and rebuilds only a changed bore", () => {
  for (const count of [8, 16]) {
    for (const edit of ["none", "key", "bore"]) {
      let builds: number = 0;
      const uses: Record<string, IAutoMoviePartUse> = { base: { part: { type: "frame", ports: {} } } };
      for (let i = 0; i < count; ++i) {
        const shape = keyedCourse(String(i), edit === "bore" && i === 1 ? 0.02 : 0.01);
        const hole = shape.keyedHoles![0]!;
        const renamed = edit === "key" && i === 1;
        uses["tile_" + i] = {
          part: {
            type: "leaf",
            ports: {},
            element: {
              shape: renamed ? {
                ...shape,
                keyedHoles: [{
                  ...hole,
                  segments: hole.segments.map((s, j) => j === 2 ? { ...s, key: "new" } : s),
                }],
                paintZones: shape.paintZones!.map((zone, j) => j === 1 ? { ...zone, segment: "new" } : zone),
              } : shape,
              color: "#eeeeee",
              roughness: 0.5,
              weight: { type: "measured", kg: 0.2 },
            },
          },
          copies: [{ key: "k", frame: { xyz: [i * 0.2, 0, 0], xyzw: [0, 0, 0, 1] } }],
        };
      }
      const made = AutoMovieGeometryModel.assemblePart({
        id: "course-copies",
        root: { part: { type: "assembly", base: "base", uses, joins: {} } },
        formsOf: (request) => {
          if (request.shape.type === "extrusion") ++builds;
          return AutoMovieGeometryModel.buildForms(request);
        },
      });
      if (!made.success) assert.fail(JSON.stringify(made.errors));
      assert.equal(builds, edit === "bore" ? 2 : 1);
      for (let i = 0; i < count; ++i) {
        const groups = made.value.drawingGroups?.filter((g) => g.occurrence[1] === "tile_" + i + "[k]");
        const face = edit === "key" && i === 1 ? "new" : "bore" + i + "2";
        assert.ok(groups?.some((g) => g.zoneId === "red" + i && g.face === face));
        assert.ok(groups?.some((g) => g.zoneId === "blue" + i && g.face === "rim" + i + "0"));
      }
    }
  }
});
