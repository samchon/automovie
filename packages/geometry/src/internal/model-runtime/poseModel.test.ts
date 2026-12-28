import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelRecord } from "./IModelRecord";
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

test("repeated joint queries within one pose reuse the composed joint frame", (): void => {
  const record: IModelRecord = slides();
  const posed = poseModel(record)({ drive: [1], near: [0.5], far: [0] });
  const first = posed.joint("near");
  const second = posed.joint("near");
  assert.equal(first, second);
  assert.ok(Math.abs(first.translation.x + first.translation.y + first.translation.z - 1.5) <= 1e-12);
});
