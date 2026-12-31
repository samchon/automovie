import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { portSites } from "../../internal/test/parts/portSites";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBow } from "./AutoMovieArchetypeBow";

for (const [label, params, states] of [
  [
    "longbow",
    { kind: "longbow", drawTravel: 0.55 },
    [{ string: 0.05 }, { string: 0.1 }],
  ],
  [
    "recurve",
    { kind: "recurve", drawTravel: 0.55, kg: 1.8 },
    [{ string: 0.05 }, { string: 0.1 }],
  ],
  [
    "crossbow",
    { kind: "crossbow", spanning: "cranequin", drawTravel: 0.28 },
    [{ crank: 3600 }, { crank: 7200 }],
  ],
] as readonly (readonly [
  string,
  AutoMovieArchetypeBow.IPartParams,
  readonly Readonly<Record<string, number>>[],
])[])
  test(`the grip or stock retains its physical invariants as the string moves (${label})`, () => {
    const bow = AutoMovieArchetypeBow.part(params);
    assertPartDualDetail({ bow });
    const ported = portSites(bow);
    for (const state of states) {
      assertPartDetail(ported, {
        ports: ["base", "site:nock", "site:upperLimb"],
        state,
        label: `${label} ${JSON.stringify(state)}`,
      });
    }
  });

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(AutoMovieArchetypePart.model("bow-part", root)));
  const make = (params?: AutoMovieArchetypeBow.IPartParams): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(AutoMovieArchetypeBow.part(params));
  try {
    requireArchetypeFixture(session.add(AutoMovieArchetypePart.model("bow-part", make())));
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
