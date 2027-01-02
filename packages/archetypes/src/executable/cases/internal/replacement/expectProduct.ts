import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";

import { assertNear } from "../../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";

/** Check the declared specimen against the named public requirements in its fixture. */
export function expectProduct(
  part: IAutoMoviePart,
  expected: {
    readonly sites?: readonly string[];
    readonly controls?: readonly string[];
    readonly ports?: readonly string[];
    readonly kg?: number;
  },
): void {
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.deepEqual(result.errors, []);
    assert.ok(result.bounds);
    const { x, y, z } = result.bounds.size;
    assert.ok([x, y, z].every((size) => Number.isFinite(size) && size >= 0));
    assert.ok(x + y + z > 0);
    if (expected.kg !== undefined) assertNear(result.weight!.mass, expected.kg, "mass");
    for (const name of expected.sites ?? []) {
      const sites = result.sites!.filter(({ id }) => id === name);
      assert.equal(sites.length, 1, name);
      const position = sites[0]!.frame.translation;
      assert.ok([position.x, position.y, position.z].every(Number.isFinite), name);
    }
    for (const name of expected.controls ?? []) {
      assert.ok(Object.hasOwn(result.controls!, name), name);
      assert.ok(Number.isFinite(result.controls![name]), name);
    }
    for (const name of expected.ports ?? []) {
      assert.ok(Object.hasOwn(result.ports!, name), name);
      assert.ok(result.ports![name]!.xyz.every(Number.isFinite), name);
    }
  } finally {
    compiler.close();
  }
}
