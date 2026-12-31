import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeBowlingPin } from "./AutoMovieArchetypeBowlingPin";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("bowling pin stands at its base with rest and grip sites and the USBC mass", () => {
  const pin = readPartProducts(compiler, AutoMovieArchetypeBowlingPin.part());
  assert.deepEqual(pin.errors, []);
  assert.ok(pin.weight !== null && Math.abs(pin.weight.mass - 56 * 0.028349523125) < 1e-8);
  assert.ok(pin.bounds !== null && Math.abs(pin.bounds.min.y) < 1e-9 && Math.abs(pin.bounds.max.y - 15 * 0.0254) < 1e-6);
  assert.deepEqual([...(pin.sites ?? []).map(({ id }) => id)].sort(), ["belly", "grip", "rest"]);
});
