import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBow } from "./AutoMovieArchetypeBow";

for (const [params, seed] of [
  [{ kind: "longbow", nockHeight: 0.012 }, 1],
  [{ kind: "recurve", depth: 0.034, mass: 1.8, draw: 160 }, 3],
  [{ kind: "crossbow", spanning: "cranequin", triggerTravel: 0.01 }, 5],
] as const)
  test(`the grip or stock retains its depth as the string moves (${params.kind})`, () => {
    const low = AutoMovieArchetypeBow.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeBow.create(params, seed));
    const high = AutoMovieArchetypeBow.create({ ...params, detail: "high" }, seed);
    // A cranequin draws the string 5.5 inches in thirty turns.
    assertArchetypeDetail(low, high, params.kind === "crossbow"
      ? [{ crank: [3600] }, { crank: [7200] }] : [{ string: [0.05] }, { string: [0.1] }]);
    // The limbs change their form with the string and keep the surface that they have.
    assert.deepEqual(high.drawings!.map(({ part }) => part).sort(), {
      longbow: ["grip"], recurve: ["grip", "riser"],
      crossbow: ["crankGrip", "foreStock", "gearCase", "stirrup", "stock"],
    }[params.kind]);
    const { dimensions, parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === (params.kind === "crossbow" ? "stock" : "grip"))!.geometry;
    assert.ok(geometry.type === "mesh");
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === (params.kind === "crossbow" ? 0 : 2));
    const span: number = Math.max(...values) - Math.min(...values);
    assert.ok(Math.abs(span - (dimensions.depth!)) <= 1e-12);
  });

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("bow-part", root)));
  const make = (params?: AutoMovieArchetypeBow.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeBow.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("bow-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ kind: "recurve", drawTravel: 0.58 }),
      () => make({ kind: "crossbow", spanning: "cranequin" }),
      () => make({ kind: "crossbow", spanning: "stirrup" }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
