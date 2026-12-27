import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeKeyBank } from "./AutoMovieArchetypeKeyBank";

test("moves one keyed control without its neighbor", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("piano-key-bank", root)));

  const whiteKey = AutoMovieArchetypeKeyBank.key({
    width: 0.022,
    height: 0.018,
    length: 0.145,
    stroke: 0.01,
    kg: 0.04,
  });
  const damperPedal = AutoMovieArchetypeKeyBank.pedal({
    width: 0.047,
    thickness: 0.012,
    depth: 0.115,
    travel: 7.25,
    kg: 0.35,
  });

  const orderedKeys: readonly AutoMovieArchetypeKeyBank.IKeySlot[] = [
    { key: "A0", x: -0.023 },
    { key: "B0", x: 0 },
    { key: "C1", x: 0.023 },
  ];
  const reorderedKeys: readonly AutoMovieArchetypeKeyBank.IKeySlot[] = [
    { key: "C1", x: 0.023 },
    { key: "A0", x: -0.023 },
    { key: "B0", x: 0 },
  ];
  const pedalMount: AutoMovieArchetypeKeyBank.IPedalMount = {
    name: "damperPedal",
    x: 0.09,
    y: -0.64,
    z: 0.095,
    part: damperPedal,
  };

  const makeBank = (
    keys: readonly AutoMovieArchetypeKeyBank.IKeySlot[],
    pedals?: readonly AutoMovieArchetypeKeyBank.IPedalMount[],
  ): IAutoMoviePartUse =>
    A.use(
      AutoMovieArchetypeKeyBank.create({
        bedWidth: 0.09,
        bedDepth: 0.15,
        keyPart: whiteKey,
        keys,
        pedals,
      }),
    );

  try {
    requireArchetypeFixture(
      session.add(A.model("piano-key-bank", makeBank(orderedKeys, [pedalMount]))),
    );
    assert.equal(changes(makeBank(orderedKeys, [pedalMount])), false);

    // Reordering keyed entries, adding per-key value overrides, omitting pedals,
    // or adding a second independent pedal each register cleanly.
    for (const next of [
      () => makeBank(reorderedKeys, [pedalMount]),
      () =>
        makeBank(
          [
            { key: "A0", x: -0.023, detail: "high" },
            { key: "B0", x: 0 },
            { key: "C1", x: 0.023 },
          ],
          [pedalMount],
        ),
      () => makeBank(orderedKeys),
      () =>
        makeBank(orderedKeys, [
          pedalMount,
          { name: "softPedal", x: -0.09, y: -0.64, z: 0.095, part: damperPedal },
        ]),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});

// Open until AC21/AC22/AC24 pose individual keys and pedals and verify pinned bindings across reorder.
test.todo("depresses A0 and damperPedal while leaving B0 at rest and preserves bindings when reordered");
