import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypePell } from "./AutoMovieArchetypePell";

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("pell-part", root)));
  const make = (params?: AutoMovieArchetypePell.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypePell.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("pell-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ footing: "ground" }),
      () => make({ footing: "stand", footSpan: 1.1, height: 2.0 }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
