import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";

import type { IAuthoredCount } from "./IAuthoredCount";
import { buildPart } from "./buildPart";

/**
 * Require that a valid count builds as many as it says, and that any other one builds none of
 * its group, keeps all else and is reported once with its own value.
 */
export function assertAuthoredCount({
  part,
  input,
  least,
  built,
  group,
  named,
  kg,
}: IAuthoredCount): void {
  const beside = (names: readonly string[], own: RegExp | undefined): readonly string[] =>
    names.filter((name) => own?.test(name) !== true);
  const compiler = new AutoMovieCompiler();
  try {
    const whole = buildPart(compiler, part());
    assert.deepEqual(whole.told, []);
    for (const count of new Set([-1, 0, 0.5, 1, 1.5, 2.5, 3.5, least, least + 2])) {
      const thing = buildPart(compiler, part(count));
      const valid: boolean = Number.isInteger(count) && count >= least;
      assert.deepEqual(thing.told, valid ? [] : [[input, count]], `${count}`);
      assert.equal(
        thing.parts.filter((id) => group.test(id)).length,
        valid ? built(count) : 0,
        `${count}`,
      );
      assert.deepEqual(beside(thing.parts, group), beside(whole.parts, group), `${count}`);
      assert.deepEqual(beside(thing.sites, named), beside(whole.sites, named), `${count}`);
      if (named !== undefined)
        assert.equal(thing.sites.some((id) => named.test(id)), valid && count > 0, `${count}`);
      if (!valid)
        assert.ok(Math.abs(thing.mass - kg) <= 1e-9, `${count}: ${thing.mass}, not ${kg}`);
    }
  } finally {
    compiler.close();
  }
}
