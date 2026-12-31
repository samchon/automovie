import { nclose } from "@automovie/config";
import type {
  IAutoMovieLinkBody,
  IAutoMoviePartImport,
  IAutoMoviePhysicalShape,
  IAutoMovieSuppliedRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

const frame = (x: number) => ({
  position: { x, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
});
const box = (x: number, size = 1): IAutoMoviePhysicalShape => ({
  id: String(x), kind: "box", material: "wood", transform: frame(x),
  halfExtents: { x: size, y: 1, z: 1 },
});
const rig = (bodies: IAutoMovieLinkBody[]): IAutoMovieSuppliedRig["entity"] => ({
  root: { id: "base", frame: frame(5) }, bodies, joints: [], sites: [],
});
const imported = (bodies: IAutoMovieLinkBody[]): IAutoMoviePartImport => ({
  type: "import", ports: {},
  source: { type: "supplied-model", id: "rig", source: { type: "rig", entity: rig(bodies) } },
});
const assemble = (part: IAutoMoviePartImport) =>
  AutoMovieGeometryModel.assemblePart({ id: "carrier", root: { part } });

test("imported bodies keep a rig collider on its carrier with no drawing", () => {
  let reads = 0;
  const shape = box(2);
  const made = assemble(imported([{
    link: "base", parts: [], body: null,
    shapes: [{ ...shape, get transform() { ++reads; return frame(2); } }],
  }]));
  assert.ok(made.success);
  assert.deepEqual(made.value.model.parts, []);
  const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: [], controls: [] });
  assert.ok(reader.success);
  const posed = reader.value.solids({});
  assert.ok(posed.success);
  assert.deepEqual(posed.value, [{ ...shape, transform: frame(7) }]);
  assert.equal(reads, 1);
});

test("imported bodies weigh displaced boxes by volume and shift their tensors once", () => {
  const made = assemble(imported([{
    link: "base", parts: [], shapes: [box(0), box(3, 2)],
    body: { mass: 3, centerOfMass: null },
  }]));
  assert.ok(made.success);
  const properties = made.value.model.properties!;
  assert.deepEqual(properties.centerOfMass, frame(7).position);
  assert.ok(nclose(properties.inertia.xx, 2, 1e-14));
  assert.ok(nclose(properties.inertia.yy, 10, 1e-14));
  assert.ok(nclose(properties.inertia.zz, 10, 1e-14));
  assert.deepEqual(Object.values(made.value.masses), [3]);
});

test("imported bodies retain stated axes and centre without reading a collider dimension", () => {
  let reads = 0;
  const made = assemble(imported([{
    link: "base", parts: [], shapes: [{
      kind: "sphere", id: "ball", material: "wood", transform: frame(0),
      get radius() { ++reads; return 3; },
    }],
    body: { mass: 3, centerOfMass: frame(4).position },
    inertia: { x: 1, y: 2, z: 3 },
  }]));
  assert.ok(made.success);
  assert.deepEqual(made.value.model.properties!.centerOfMass, frame(9).position);
  assert.equal(made.value.model.properties!.inertia.zz, 3);
  assert.equal(reads, 1);
});

test("imported bodies keep their mass and solids through a mirrored compiled reference", () => {
  const part = imported([{
    link: "base", parts: [], body: { mass: 6, centerOfMass: null },
    shapes: [{ kind: "hull", id: "wedge", material: "stone", transform: frame(1),
      points: [frame(0).position, frame(4).position, { x: 0, y: 4, z: 0 }, { x: 0, y: 0, z: 4 }] }],
  }]);
  const original = AutoMovieGeometryModel.assemblePart({ id: "source", root: { part }, mass: "omit" });
  assert.ok(original.success);
  const made = AutoMovieGeometryModel.assemblePart({
    id: "outer", resolveCompiled: () => original.value,
    root: { part: {
      type: "assembly", joins: {}, base: "piece",
      uses: { piece: { mirror: "x", part: { type: "reference", target: "part-model", id: "source" } } },
    } },
  });
  assert.ok(made.success);
  assert.deepEqual(made.value.model.parts, []);
  const shapes = Object.values(made.value.solids).flat();
  assert.equal(shapes.length, 1);
  const shape = shapes[0]!;
  assert.ok(shape.kind === "hull");
  assert.equal(shape.transform.position.x, -6);
  assert.equal(Math.min(...shape.points.map((p) => p.x)), -4);
  const physical = made.value.model.properties!;
  assert.ok(nclose(physical.centerOfMass.x, -7, 1e-14));
  assert.ok(nclose(physical.inertia.xx, 7.2, 1e-13));
  assert.ok(nclose(physical.inertia.xy, -1.2, 1e-13));
  assert.deepEqual(Object.keys(made.value.moments), Object.keys(made.value.solids));
});

test("imported bodies preserve a declared off-centre pivot when estimating inertia", () => {
  const made = assemble(imported([{
    link: "base", parts: [], body: { mass: 2, centerOfMass: frame(1).position },
    shapes: [{ kind: "capsule", id: "button", material: "wood", transform: frame(3),
      halfLength: 0, radius: 1 }],
  }]));
  assert.ok(made.success);
  const physical = made.value.model.properties!;
  assert.equal(physical.centerOfMass.x, 6);
  assert.ok(nclose(physical.inertia.xx, 0.8, 1e-14));
  assert.ok(nclose(physical.inertia.yy, 8.8, 1e-14));
});

test("imported bodies on moving links use the same frame for solids and inertia", () => {
  const entity = rig([{
    link: "arm", parts: [], shapes: [box(2)],
    body: { mass: 3, centerOfMass: null },
  }]);
  const made = assemble({
    type: "import", ports: {}, controls: { lift: { joint: "arm" } },
    source: { type: "supplied-model", id: "armature", source: { type: "rig", entity: {
      ...entity, joints: [{ parent: "base", child: "arm", frame: frame(1),
        motion: { type: "axes", axes: [{
          id: "lift", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0,
        }] },
      }],
    } } },
  });
  assert.ok(made.success);
  const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: [], controls: ["lift"] });
  assert.ok(reader.success);
  const posed = reader.value.solids({ lift: 2 });
  assert.ok(posed.success);
  assert.deepEqual(posed.value.map((s) => s.transform.position), [{ x: 8, y: 2, z: 0 }]);
  assert.equal(made.value.linkProperties["arm"]!.centerOfMass.x, 2);
  assert.equal(made.value.model.properties!.centerOfMass.x, 8);
});

test("imported bodies read each original collider frame once across a rigid group", () => {
  const counts = [8, 16].map((n) => {
    let reads = 0;
    const shapes = Array.from({ length: n }, (_, i) => ({
      ...box(i), get transform() { ++reads; return frame(i); },
    }));
    const made = assemble(imported([{ link: "base", parts: [], body: null, shapes }]));
    assert.ok(made.success);
    return reads;
  });
  assert.deepEqual(counts, [8, 16]);
});

test("imported bodies report a missing source for their inertia", () => {
  const made = assemble(imported([{
    link: "base", parts: [], shapes: [], body: { mass: 2, centerOfMass: frame(0).position },
  }]));
  assert.ok(!made.success);
  assert.ok(made.errors.some(({ segments }) => segments.at(-1) === "inertia"));
});

test("imported bodies keep a shared collider separate from a drawing with the same name", () => {
  const made = assemble({
    type: "import", ports: {},
    source: { type: "supplied-model", id: "pair", source: { type: "asset", model: {
      name: "pair", origin: "imported", body: null, asset: null, materials: [],
      parts: ["one", "two"].map((id) => ({
        id, name: id, attachedBone: null, transform: null, material: null,
        geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
      })),
      entity: { ...rig([{
        link: "base", parts: ["one", "two"], shapes: [{ ...box(1), id: "one" }, box(3)],
        body: { mass: 5, centerOfMass: null },
      }]), id: "pair" },
    } } },
  });
  assert.ok(made.success);
  assert.deepEqual(Object.values(made.value.solids).flat().map((s) => s.transform.position.x), [6, 8]);
  assert.equal(made.value.solids["one"], undefined);
  assert.equal(made.value.masses["one"], undefined);
  assert.deepEqual(made.value.unknownMass, []);
  assert.equal(made.value.model.properties!.mass, 5);
});
