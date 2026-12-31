import type { IAutoMovieEnvironment } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigMaking } from "../../services/AutoMovieKinematicsRigMaking";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { readDeclaration } from "./readDeclaration";

test("a staged panel takes the exact mass and inertia of its own occurrence in either body order", () => {
  const half = { x: 1, y: 0.5, z: 0.1 };
  const expected = createBlockRig({ id: "panel", half, mass: 800, sites: [] }).links[0]!.mass!;
  const box = createBlockRig({ id: "panel", half, mass: null, sites: [] });
  const path = ["hall", "ground", "walls", "1", "releases", "panel"] as const;
  const release: IAutoMovieEnvironment.IWallRelease = {
    layer: "hall", boundary: "ground/walls/1", from: "room", to: null, crossings: [],
    outline: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 0, y: 1 }],
    massKg: 800, mass: expected,
  };
  const world = AutoMovieKinematicsRigMaking.environment("yard", { key: "yard", anchored: [], movable: [] }, [],
    [{ id: "picked", path, iterations: [1], release }]);
  const yard = { ...placeBody("yard", world, {}, true), rig: { type: "reference", target: "environment", id: "yard" } } as const;
  const picked = { ...placeBody("box", box), replaces: { path, iterations: [1], from: atMoment("pickup") } };
  const other = { ...placeBody("other", box), replaces: { path, iterations: [0] } };
  for (const bodies of [[picked, yard, other], [yard, other, picked]]) {
    let reads = 0;
    const result = readDeclaration({
      passes: bindPasses(), rig: () => { ++reads; return { success: true, value: world }; },
      staging: {
        ...TRIAL_SETTING, id: "take", end: atMoment("end"), bodies,
        statements: [momentAt("pickup", 0.5), momentAt("end", 1)],
      },
    });
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    assert.equal(reads, 1);
    assert.deepEqual(result.value.rigs.box!.rig.links[0]!.mass, expected);
    assert.equal(result.value.rigs.other!.rig.links[0]!.mass, null);
    assert.equal(box.links[0]!.mass, null);
  }
  const conflict = readDeclaration({
    passes: bindPasses(), rig: () => ({ success: true, value: world }),
    staging: {
      ...TRIAL_SETTING, id: "conflict", end: atMoment("end"),
      bodies: [yard, { ...picked, rig: createBlockRig({ id: "panel", half, mass: 1, sites: [] }) }, other],
      statements: [momentAt("pickup", 0.5), momentAt("end", 1)],
    },
  });
  assert.ok(!conflict.success && conflict.value);
  assert.deepEqual(conflict.errors.map(({ kind, segments }) => [kind, segments]), [["conflict", ["bodies", 1, "replaces"]]]);
  assert.equal(conflict.value.rigs.other!.rig.links[0]!.mass, null);
});
