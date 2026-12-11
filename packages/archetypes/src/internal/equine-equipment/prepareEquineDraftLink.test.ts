import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { prepareEquineDraftLink } from "./prepareEquineDraftLink";

test("closes a trace at its moving guide eye and lets it slack as the guide returns", (): void => {
  const rest: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const draft: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0.65 };
  const eye = prepareEquineDraftLink(1, 0.2);
  const pulling: IAutoMovieVector3 = eye(draft, rest, axis, 0);
  assert.ok(Math.abs(AutoMovieEngineVector3.distance(draft, pulling) - 1) <= 1e-12);
  assert.ok(pulling.z < 0);
  const braking: IAutoMovieVector3 = eye(draft, rest, axis, 1);
  assert.deepEqual(braking, rest);
  assert.ok(AutoMovieEngineVector3.distance(draft, braking) < 1);

  // The live span now requires extension even after the spring has returned.
  const surge: IAutoMovieVector3 = { ...draft, z: 0.9 };
  const extended: IAutoMovieVector3 = eye(surge, rest, axis, 1);
  assert.ok(extended.z > 0);
  assert.ok(Math.abs(AutoMovieEngineVector3.distance(surge, extended) - 1) <= 1e-12);
  assert.throws(() => eye({ ...surge, z: 1.1 }, rest, axis, 1), AutoMovieArchetypeRefusal);
});
