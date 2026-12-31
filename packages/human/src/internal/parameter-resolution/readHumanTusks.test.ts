import assert from "node:assert/strict";

import type { IAutoMovieHumanTusk } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../index";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";

test("tusk selection keeps independent roots through author correction and replay", (): void => {
  const left: IAutoMovieHumanTusk = {
    root: "lower.left.canine", exposedLength: 24, splay: 60, curvature: -60, taper: 0.5, opening: "part",
  };
  const right: IAutoMovieHumanTusk = {
    root: "upper.right.centralIncisor", exposedLength: 18, splay: 0, curvature: 0, taper: 1,
  };
  const given = createHumanParameterExample();
  const admit = (tusks: unknown[]) =>
    AutoMovieHumanParameters.decode(JSON.stringify({ ...given, design: { parts: { tusks } } }));
  const pair = admit([left, right]);
  assert.ok(pair.success);
  assert.deepEqual(pair.value.parameters.design?.parts?.tusks, [left, right]);
  assert.ok(Object.isFrozen(pair.value.parameters.design?.parts?.tusks));
  assert.ok(Object.isFrozen(pair.value.parameters.design?.parts?.tusks?.[0]));
  assert.deepEqual(AutoMovieHumanParameters.restore(pair.value.identity).value, pair.value);
  const partial = admit([
    left,
    { ...left, curvature: 30 },
    { ...right, root: "upper.left.lost", exposedLength: 0, splay: 90, curvature: -180, taper: 2 },
    right,
  ]);
  assert.ok(!partial.success && partial.value);
  assert.deepEqual(partial.value.parameters.design?.parts?.tusks, [left, right]);
  assert.deepEqual(partial.errors.map(({ path }) => path), [
    "1.root", "2.root", "2.exposedLength", "2.splay", "2.curvature", "2.taper",
  ].map((suffix) => "$.design.parts.tusks." + suffix));
  assert.deepEqual(admit([]).value, AutoMovieHumanParameters.admit(given).value);
});
