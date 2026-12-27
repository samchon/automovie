import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("holster-part", root)));
  const make = (params?: AutoMovieArchetypeHolster.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeHolster.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("holster-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ kind: "scabbard", flap: false }),
      () => make({ kind: "sheath", flap: false }),
      () => make({ kind: "quiver", flap: false }),
      () => make({ kind: "pouch", flap: true, flapOpen: 140 }),
      () => make({ kind: "holster", model: "highRide", flap: false }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
