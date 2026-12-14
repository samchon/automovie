import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics } from "@automovie/engine";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { narrowHumanBody } from "./narrowHumanBody";

const narrow = { flexion: { minimum: 0, maximum: 30 }, abduction: { minimum: -180, maximum: 180 }, twist: { minimum: -180, maximum: 180 } };

test("returns the source body for no narrowing", async () => {
  const body = await humanFixtureBody("m-average");
  assert.equal(narrowHumanBody(body, {}), body);
});

test("narrows only the named joint, from the source, and keeps every bone at its index", async () => {
  const body = await humanFixtureBody("m-average");
  const once = narrowHumanBody(body, { leftLowerArm: narrow as never });
  assert.equal(once.source, body);
  const elbow = AutoMovieEngineKinematics.getConstraint("leftLowerArm", once.bones[AutoMovieEngineBoneIndex.leftLowerArm]!.constraint ?? null)!;
  assert.ok(elbow.flexion!.max <= 30 && elbow.flexion!.min >= 0);
  assert.equal(once.bones[AutoMovieEngineBoneIndex.rightLowerArm], body.bones[AutoMovieEngineBoneIndex.rightLowerArm]);
  // Narrowing a narrowed body starts again from its source.
  const twice = narrowHumanBody(once, { rightLowerArm: narrow as never });
  assert.equal(twice.source, body);
  assert.equal(twice.bones[AutoMovieEngineBoneIndex.leftLowerArm], body.bones[AutoMovieEngineBoneIndex.leftLowerArm]);
  assert.equal(narrowHumanBody(once, {}), body);
});

test("preserves lazy tangle derivation and shares the source body's materialized model", async () => {
  const body = await humanFixtureBody("m-average");
  const once = narrowHumanBody(body, { leftLowerArm: narrow as never });
  assert.equal(typeof Object.getOwnPropertyDescriptor(body, "tangle")?.get, "function");
  assert.equal(typeof Object.getOwnPropertyDescriptor(once, "tangle")?.get, "function");
  assert.equal(once.tangle, body.tangle);
  assert.equal(Object.getOwnPropertyDescriptor(once, "tangle")?.get, undefined);
});
