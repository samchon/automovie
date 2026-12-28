import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelRecord } from "./IModelRecord";
import { modelReader } from "./modelReader";
import { poseModel } from "./poseModel";

const NAMES: readonly string[] = ["drive", "near", "far"];

/** Three cubes on slides of their own. The second slide rides the first one. */
function slides(): IModelRecord {
  return assembleTestModel({
    id: "test", family: "case", name: "case", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    sites: [], materials: [], images: [], fragments: [], lines: [],
    physics: { mass: 2, material: "wood" },
    parts: NAMES.map((name) => ({ id: `${name}.cube`, shape: { type: "box" as const, width: 1, height: 1, depth: 1 } })),
    connections: NAMES.map((name, i) => ({ parent: { part: null, offset: { y: 2 * i } }, child: { part: `${name}.cube` } })),
    joints: NAMES.map((name, i) => ({
      id: name, kind: "slider" as const, at: { part: null }, travel: 4, carries: [`${name}.cube`], ...(i === 1 ? { rides: "drive" } : {}),
    })),
  });
}

test("one part is posed with the joints that carry it and no other", (): void => {
  const record: IModelRecord = slides();
  const read: string[] = [];
  const rows: IAutoMovieModelReader.IState = { drive: [1], near: [0.5], far: [2] };
  const state: IAutoMovieModelReader.IState = Object.defineProperties({}, Object.fromEntries(NAMES.map((name) =>
    [name, { enumerable: true, get: () => (read.push(name), rows[name]) }])));
  const posed = poseModel(record)(state);
  const place = (name: string): number => record.model.parts.findIndex(({ id }) => id === `${name}.cube`);
  const rest = record.model.parts[place("near")]!;
  const moved = posed.part!(place("near"));
  // Both slides run the same way, and the cube has gone as far as the two together.
  const [a, b] = [rest.transform?.translation ?? { x: 0, y: 0, z: 0 }, moved.transform!.translation];
  assert.ok(Math.abs(Math.abs(b.x - a.x + (b.y - a.y) + (b.z - a.z)) - 1.5) <= 1e-12);
  assert.ok(!read.includes("far"), read.join());
  // The whole table says the same of it.
  assert.deepEqual(posed.parts[place("near")], moved);
  assert.ok(read.includes("far"));
});

test("a model at rest gives its own parts", (): void => {
  const record: IModelRecord = slides();
  const posed = poseModel(record)({ drive: [0], near: [0], far: [0] });
  assert.equal(posed.parts, record.model.parts);
  assert.equal(posed.affordances, record.model.affordances);
});

test("a posed channel resolves a sparse target once, only for drawing reads, and refuses unknown targets", () => {
  const original = slides();
  for (const count of [4, 8]) {
    let reads = 0;
    const record: IModelRecord = {
      ...original,
      statedRig: { channels: [{ id: "grow", unit: "share", rest: 0, range: null }] },
      model: {
        ...original.model,
        parts: original.model.parts.map((part, i) => ({
          ...part,
          geometry: {
            type: "mesh" as const,
            mesh: {
              skin: null, uvs: null, normals: null, indices: null,
              positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
              targets: [{
                name: i === 0 ? "grow" : "missing", indices: [1], normals: null,
                get positions() { ++reads; return [2, 0, 0]; },
              }],
            },
          },
        })),
      },
    };
    const posed = poseModel(record)({ drive: [0], near: [0], far: [0], grow: [0.25] });
    const first = posed.part!(0);
    assert.equal(first.transform, record.model.parts[0]!.transform);
    assert.equal(reads, 0);
    for (let i = 0; i < count; ++i) {
      const { geometry } = posed.parts[0]!;
      assert.equal(geometry.type, "mesh");
      assert.deepEqual(geometry.mesh.positions, [0, 0, 0, 1.5, 0, 0, 0, 1, 0]);
    }
    assert.equal(reads, 1);
    const result = modelReader(record, { tables: ["mesh"], sites: [] }).read({
      type: "mesh", part: record.model.parts[1]!.id, state: { grow: [0.5] },
    });
    assert.ok(!result.success && result.errors.some(({ reason }) => reason.includes("deformation")));
  }
});

test("a sparse drawing binds once and checks every target before reading any offsets", () => {
  const original = slides();
  for (const count of [4, 8]) {
    const ids = ["Grow", "GROW", ...Array.from({ length: count }, (_, i) => "step" + i)];
    let names = 0;
    let reads = 0;
    const target = (id: string) => ({
      get name() { ++names; return id; },
      indices: [1], normals: null,
      get positions() { ++reads; return [2, 0, 0]; },
    });
    const record: IModelRecord = {
      ...original, statedRig: { channels: ids.map((id) => ({ id, unit: "share", rest: 0, range: null })) },
      model: {
        ...original.model,
        parts: original.model.parts.map((part, i) => ({
          ...part, geometry: { type: "mesh" as const, mesh: {
            skin: null, uvs: null, normals: null, indices: null,
            positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
            targets: (i === 0 ? ids : ["Grow", i === 1 ? "unknown" : "grow"]).map(target),
          } },
        })),
      },
    };
    const pose = poseModel(record);
    const unresolved: boolean[] = [];
    for (let i = 1; i <= count; ++i) {
      const posed = pose({
        drive: [0], near: [0], far: [0], ...Object.fromEntries(ids.map((id) => [id, [0]])),
        Grow: [i / count],
      });
      for (const index of [0, 1, 2]) {
        const { geometry } = posed.part!(index);
        assert.equal(geometry.type, "mesh");
        if (index === 0) assert.equal(geometry.mesh.positions[3], 1 + 2 * i / count);
        else unresolved.push(!!geometry.mesh.targets?.length);
      }
    }
    assert.deepEqual([names, reads, unresolved.every(Boolean)], [ids.length + 4, count, true]);
  }
});

test("repeated joint queries within one pose reuse the composed joint frame", (): void => {
  const record: IModelRecord = slides();
  const posed = poseModel(record)({ drive: [1], near: [0.5], far: [0] });
  const first = posed.joint("near");
  const second = posed.joint("near");
  assert.equal(first, second);
  assert.ok(Math.abs(first.translation.x + first.translation.y + first.translation.z - 1.5) <= 1e-12);
});
