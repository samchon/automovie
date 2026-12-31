import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWallClock } from "./AutoMovieArchetypeWallClock";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("wall clock hangs with its back on the wall and three hands", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeWallClock.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null && product.weight !== null);
  assertNear(product.weight.mass, 0.7, "mass");
  assertNear(product.bounds.size.y, 0.3, "height");
  assertNear(product.bounds.size.z, 0.04, "depth");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["wall"]);
  assert.ok(product.controls !== null);
  assert.deepEqual(Object.keys(product.controls).sort(), ["hourHand", "minuteHand", "secondHand"]);
});

test("wall clock drives minute and hour hands from the second hand", () => {
  const part = AutoMovieArchetypeWallClock.part();
  const posed = readPartProducts(compiler, part, { secondHand: 120 });
  assert.deepEqual(posed.errors, []);
  assert.ok(posed.controls !== null);
  assertNear(posed.controls.minuteHand!, 2, "minute hand after 120 seconds");
  assertNear(posed.controls.hourHand!, 120 / 720, "hour hand after 120 seconds");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeWallClock.part({ diameter: -0.3 }));
  assert.ok(faulty.errors.length > 0, "negative diameter reports a finding");
});
