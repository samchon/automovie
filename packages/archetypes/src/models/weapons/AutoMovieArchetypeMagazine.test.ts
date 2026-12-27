import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeMagazine } from "./AutoMovieArchetypeMagazine";

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("magazine-part", root)));
  const make = (params?: AutoMovieArchetypeMagazine.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeMagazine.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("magazine-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ kind: "pistol", loaded: true }),
      () => make({ kind: "rifle", loaded: false }),
      () => make({ kind: "rifle", loaded: true, kg: 0.2 }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
