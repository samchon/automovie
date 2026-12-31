import type { IAutoMovieRig, IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigMaking } from "../../services/AutoMovieKinematicsRigMaking";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { readDeclaration } from "./readDeclaration";

test("a replacement removes only the matching occurrence from the environment rig", () => {
  const selected: IAutoMovieStagingBody.IPlacement = { path: ["a/b"], iterations: [1] };
  const placements = [selected, { ...selected, iterations: [0] }, { ...selected, path: ["a", "b"] as const }]
    .map((placement, i) => ({ ...placement, id: String(i) }));
  const world = AutoMovieKinematicsRigMaking.environment("yard", {
    key: "yard", movable: [],
    anchored: ["0", "1", "0", "2", "wall"].map((entryId, i) => ({
      id: "solid" + i, entryId, partId: null, frame: TRIAL_ORIGIN, anchored: true, material: null,
      bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
      geometry: { kind: "sphere", radius: 1 },
    })),
  }, [], placements);
  const box = createBlockRig({ id: "box", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  const read = (replaces?: IAutoMovieStagingBody.IPlacement) => {
    const result = readDeclaration({
      passes: bindPasses(), rig: () => ({ success: true, value: world }),
      staging: {
        ...TRIAL_SETTING, id: "moving", end: atMoment("end"),
        bodies: [
          { ...placeBody("yard", world, {}, true), rig: { type: "reference", target: "environment", id: "yard" } },
          { ...placeBody("box", box), ...(replaces && { replaces }) },
        ],
        statements: [momentAt("end", 1)],
      },
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value.rigs.yard!.rig.links[0]!.solids.map(({ id }) => id);
  };
  assert.deepEqual(read(selected), ["solid1", "solid3", "solid4"]);
  assert.deepEqual(read(), ["solid0", "solid1", "solid2", "solid3", "solid4"]);
});

test("a duplicate cannot replace or erase the rig of the first body", () => {
  const block = (mass: number) => createBlockRig({
    id: "block", half: { x: 1, y: 1, z: 1 }, mass, sites: [],
  });
  const broken: IAutoMovieRig = { ...block(3), links: [] };
  for (const [first, second] of [[block(1), block(2)], [block(2), block(1)], [block(1), broken], [broken, block(1)]] as const) {
    const result = readDeclaration({
      passes: bindPasses(), rig: () => { throw new Error("Unexpected reference."); },
      staging: {
        ...TRIAL_SETTING, id: "duplicate", end: atMoment("end"),
        bodies: [placeBody("box", first), placeBody("box", second), placeBody("other", block(4))],
        statements: [momentAt("end", 1)],
      },
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ segments, kind }) => kind === "duplicate" && segments.join(".") === "bodies.1.id"));
    assert.ok(result.value);
    const { rigs, staging } = result.value;
    assert.deepEqual(staging.bodies.map(({ id }) => id), first === broken ? ["other"] : ["box", "other"]);
    assert.equal(rigs.box?.rig.links[0]!.mass?.mass, first.links[0]?.mass?.mass);
    assert.equal(staging.bodies[0]!.rig, rigs[staging.bodies[0]!.id]);
    assert.equal(staging.bodies.at(-1)!.rig.rig.links[0]!.mass!.mass, 4);
  }
});

test("simultaneous replacement across ground and riding links preserves surviving links, repeats, and delayed replacements", () => {
  const world = AutoMovieKinematicsRigMaking.environment(
    "ship",
    {
      key: "ship",
      movable: [],
      anchored: [
        { id: "pier/crate0", entryId: "pier0", partId: null, frame: TRIAL_ORIGIN, anchored: true, material: null, bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } }, geometry: { kind: "sphere", radius: 0.5 } },
        { id: "pier/bollard", entryId: "pier1", partId: null, frame: TRIAL_ORIGIN, anchored: true, material: null, bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } }, geometry: { kind: "sphere", radius: 0.5 } },
        { id: "deck/chair0", entryId: "chair0", partId: null, frame: TRIAL_ORIGIN, anchored: true, material: null, bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } }, geometry: { kind: "sphere", radius: 0.5 } },
        { id: "deck/chair1", entryId: "chair1", partId: null, frame: TRIAL_ORIGIN, anchored: true, material: null, bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } }, geometry: { kind: "sphere", radius: 0.5 } },
        { id: "deck/lamp", entryId: "lamp", partId: null, frame: TRIAL_ORIGIN, anchored: true, material: null, bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } }, geometry: { kind: "sphere", radius: 0.5 } },
      ],
    },
    [{ path: ["deck", "spot"], frame: TRIAL_ORIGIN }],
    [
      { id: "pier0", path: ["pier", "crate"], iterations: [0] },
      { id: "pier1", path: ["pier", "bollard"], iterations: [] },
      { id: "chair0", path: ["deck", "chair"], iterations: [0] },
      { id: "chair1", path: ["deck", "chair"], iterations: [1] },
      { id: "lamp", path: ["deck", "lamp"], iterations: [] },
    ],
    [{ path: ["deck"], parentPath: null, restOffset: TRIAL_ORIGIN }],
  );
  const box = createBlockRig({ id: "box", half: { x: 0.5, y: 0.5, z: 0.5 }, mass: 1, sites: [] });
  const result = readDeclaration({
    passes: bindPasses(),
    rig: () => ({ success: true, value: world }),
    staging: {
      ...TRIAL_SETTING,
      id: "multi-replace",
      end: atMoment("end"),
      bodies: [
        { ...placeBody("ship", world, {}, true), rig: { type: "reference", target: "environment", id: "ship" } },
        { ...placeBody("crate", box), replaces: { path: ["pier", "crate"], iterations: [0] } },
        { ...placeBody("chair", box), replaces: { path: ["deck", "chair"], iterations: [0] } },
        // Delayed replacement must keep the static solid intact at admission time
        { ...placeBody("lamp", box), replaces: { path: ["deck", "lamp"], iterations: [], from: atMoment("later") } },
      ],
      statements: [momentAt("later", 0.5), momentAt("end", 1)],
    },
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const shipRig = result.value.rigs.ship!.rig;
  // Both static ground and moving deck link survive!
  assert.deepEqual(shipRig.links.map(({ id }) => id), ["ground", "deck"]);
  assert.deepEqual(shipRig.links[0]!.solids.map(({ id }) => id), ["pier/bollard"]);
  // chair[0] removed, chair[1] and delayed lamp preserved on moving deck link!
  assert.deepEqual(shipRig.links[1]!.solids.map(({ id }) => id), ["deck/chair1", "deck/lamp"]);
  // Surviving riding joint and deck site remain intact!
  assert.equal(shipRig.joints?.length, 1);
  assert.ok(shipRig.sites?.some(({ id }) => id === "deck/spot"));
});
