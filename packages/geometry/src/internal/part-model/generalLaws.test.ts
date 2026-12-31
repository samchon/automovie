import { vclose } from "@automovie/config";
import type { IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

const pin: IAutoMoviePartPort = {
  accepts: "both", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
};
const base: IAutoMoviePartLeaf = {
  type: "leaf", ports: { pin },
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 }, color: "#808080", roughness: 0.5,
  },
};

test("a bound path moves its port in the outgoing frame with its own draw", () => {
  const part: IAutoMoviePartLeaf = {
    ...base,
    element: {
      ...base.element, shape: {
        type: "path", radius: 0.01,
        points: [{ x: 0, y: 0, z: 0 }, { x: { dimension: "run" }, y: 0, z: 0 },
          { x: { dimension: "run" }, y: 2, z: 0 }],
      },
    },
    ports: {
      pin: {
        ...pin, frame: { xyz: [0.25, 0.5, 0], xyzw: [0, 0, 0, 1] },
        project: { type: "along", fraction: { dimension: "share" } },
      },
    },
  };
  for (const run of [1, 2, 6]) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "rail", root: { part }, bindings: { run, share: run / (run + 2) }, units: { run: "m", share: "" },
    });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    assert.ok(vclose(made.value.ports.pin!.restFrame.translation, { x: run + 0.25, y: 0.5, z: 0 }, 1e-13));
  }
  const bad = AutoMovieGeometryModel.assemblePart({
    id: "rail", root: { part }, bindings: { run: 1, share: 2 }, units: { run: "m", share: "" },
  });
  assert.ok(!bad.success && bad.value);
  assert.equal(bad.value.ports.pin, undefined);
  assert.deepEqual(bad.errors.map(({ segments }) => segments), [["root", "ports", "pin", "project"]]);
});

test("a fixed span ends at the first surface of its displaced sibling", () => {
  for (const radius of [0.125, 0.5, 1]) {
    const wall: IAutoMoviePartLeaf = {
      ...base,
      element: { ...base.element, shape: { type: "sphere", radius: { dimension: "size" } } },
      ports: { pin: { ...pin, frame: { xyz: [0, 0.6 * radius, 0], xyzw: [0, 0, 0, 1] } } },
    };
    const span: IAutoMoviePartLeaf = {
      ...base,
      element: { ...base.element, shape: {
        type: "strut", radius: 0.01, surfaceEnds: { to: "wall" },
        from: { part: null, offset: { x: 3 } }, to: { part: null, offset: { x: 0 } },
      } },
    };
    const made = AutoMovieGeometryModel.assemblePart({
      id: "brace", bindings: { size: radius }, units: { size: "m" },
      root: { part: {
        type: "assembly", base: "wall", uses: { wall: { part: wall }, span: { part: span } },
        joins: { seam: { type: "fixed", from: { use: "wall", name: "pin" }, to: { use: "span", name: "pin" } } },
      } },
    });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const bar = made.value.scene.parts.find(({ geometry }) =>
      geometry.type === "primitive" && geometry.shape.type === "cylinder")?.geometry;
    assert.ok(bar?.type === "primitive" && bar.shape.type === "cylinder");
    assert.ok(Math.abs(bar.shape.height - (3 - 0.8 * radius)) < 1e-13);
  }
});

test("symbolic launch speed and drop become numeric scene outputs in each occurrence", () => {
  for (const [distance, duration] of [[1, 2], [3, 0.5], [0.25, 4]] as const) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "flow", bindings: { distance, duration }, units: { distance: "m", duration: "s" },
      root: { part: {
        type: "assembly", base: "source", uses: { source: { part: base } }, joins: {},
        rig: { channels: [{ id: "flow", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
        outputs: [{
          channel: "flow", factor: 1,
          to: {
            type: "stream", part: "source",
            speed: { operator: "/", left: { dimension: "distance" }, right: { dimension: "duration" } },
            falls: { operator: "/", left: { dimension: "distance" }, right: 2 },
          },
        }],
      } },
    });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const target = made.value.scene.outputs![0]!.to;
    assert.ok(target.type === "stream");
    assert.deepEqual([target.speed, target.falls], [distance / duration, distance / 2]);
  }
});

test("stream units and limits leave only the valid target and keep the failure paths in order", () => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "flow", bindings: { length: 1, seconds: 2 }, units: { length: "m", seconds: "s" },
    root: { part: {
      type: "assembly", base: "source", uses: { source: { part: base } }, joins: {},
      rig: { channels: [{ id: "flow", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
      outputs: [
        { channel: "flow", factor: 1, to: { type: "stream", part: "source", speed: -1, falls: 0 } },
        { channel: "flow", factor: 1, to: { type: "stream", part: "source", speed: { dimension: "length" }, falls: 1 } },
        { channel: "flow", factor: 1, to: { type: "stream", part: "source", speed: 1, falls: { dimension: "seconds" } } },
        { channel: "flow", factor: 1, to: { type: "stream", part: "source", speed: 0, falls: 1 } },
      ],
    } },
  });
  assert.ok(!made.success && made.value);
  assert.equal(made.value.scene.outputs!.length, 1);
  assert.deepEqual(made.errors.map(({ segments }) => segments), [
    ["root", "outputs", 0, "to", "speed"], ["root", "outputs", 0, "to", "falls"],
    ["root", "outputs", 1, "to"], ["root", "outputs", 2, "to"],
  ]);
});

test("sheet accuracy binds physical units and refuses invalid bounds at the leaf", () => {
  const force = { dimension: "force" } as const;
  const width = { dimension: "width" } as const;
  const bounds = {
    traction: { operator: "/", left: force, right: width },
    compliance: { operator: "/", left: width, right: force },
    tangentVariation: { operator: "/", left: 1, right: width },
    nodalError: { operator: "/", left: width, right: 10000 },
  } as const;
  const sheet = { type: "sheet", along: "x", source: "test", fabric: { bending: 0.001 } } as const;
  const make = (part: IAutoMoviePartLeaf) => AutoMovieGeometryModel.assemblePart({
    id: "sheet", root: { part }, bindings: { force: 8, width: 2 }, units: { force: "N", width: "m" },
  });
  const made = make({ ...base, yields: { ...sheet, accuracy: bounds } });
  assert.ok(made.success, JSON.stringify(made.success || made.errors));
  assert.deepEqual(Object.values(made.value.model.yields), [{
    ...sheet, held: [],
    accuracy: { traction: 4, compliance: 0.25, tangentVariation: 0.5, nodalError: 0.0002 },
  }]);
  for (const field of Object.keys(bounds)) {
    const wrong = make({ ...base, yields: { ...sheet, accuracy: { ...bounds, [field]: force } } });
    assert.ok(!wrong.success && wrong.value);
    assert.deepEqual(wrong.errors.map(({ segments }) => segments), [["root", "yields"]]);
    assert.deepEqual(wrong.value.model.yields, {});
  }
  const bad = make({ ...base, yields: { ...sheet, accuracy: {
    traction: -1, compliance: -Infinity, tangentVariation: -0.25, nodalError: -0.001,
  } } });
  assert.ok(!bad.success && bad.value);
  assert.deepEqual(bad.errors.map(({ segments }) => segments),
    Object.keys(bounds).map((field) => ["root", "yields", "accuracy", field]));
  assert.deepEqual(bad.value.model.yields, {});
});

test("an unjoined sheet stays loose and its fixed join pins a complete local line", () => {
  for (const half of [0.125, 0.25, 0.5]) {
    const sheet: IAutoMoviePartLeaf = {
      ...base,
      element: { ...base.element, shape: { type: "box", width: 2 * half, height: 1, depth: 0.001 } },
      ports: { edge: {
        ...pin, frame: { xyz: [0, 0.5, 0], xyzw: [0, 0, 0, 1] },
        edgeRun: { from: [-half, 0, 0], to: [{ dimension: "half" }, 0, 0] },
      } },
      yields: { type: "sheet", along: "x", fabric: { bending: 0.001 }, source: "test" },
    };
    const scope = { bindings: { half }, units: { half: "m" } } as const;
    const free = AutoMovieGeometryModel.assemblePart({ ...scope, id: "sheet", root: { part: sheet } });
    assert.ok(free.success, JSON.stringify(free.success || free.errors));
    assert.deepEqual(Object.values(free.value.model.yields), [{ ...sheet.yields, held: [] }]);
    const fixed = AutoMovieGeometryModel.assemblePart({
      ...scope, id: "screen", root: { part: {
        type: "assembly", base: "rail", uses: { rail: { part: base }, panel: { part: sheet } },
        joins: { seam: { type: "fixed", from: { use: "rail", name: "pin" }, to: { use: "panel", name: "edge" } } },
      } },
    });
    assert.ok(fixed.success, JSON.stringify(fixed.success || fixed.errors));
    const [give] = Object.values(fixed.value.model.yields);
    assert.ok(give?.type === "sheet" && give.held.length === 1);
    const surface = fixed.value.model.affordances.find(({ id }) => id === give.held[0])?.surface;
    assert.ok(surface?.type === "line");
    assert.deepEqual(surface.points, [{ x: -half, y: 0, z: 0 }, { x: half, y: 0, z: 0 }]);
  }
});
