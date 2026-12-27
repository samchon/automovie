import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { readDeclaration } from "./readDeclaration";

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
