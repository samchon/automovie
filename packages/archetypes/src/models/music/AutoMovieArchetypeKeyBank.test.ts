import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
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

test("depresses A0 and damperPedal while leaving B0 at rest and preserves bindings when reordered", () => {
  const slots: readonly AutoMovieArchetypeKeyBank.IKeySlot[] = [
    { key: "A0", x: -0.023 },
    { key: "B0", x: 0 },
    { key: "C1", x: 0.023 },
  ];
  const bank = (keys: readonly AutoMovieArchetypeKeyBank.IKeySlot[]) =>
    AutoMovieArchetypeKeyBank.create({
      bedWidth: 0.09,
      bedDepth: 0.15,
      keyPart: AutoMovieArchetypeKeyBank.key({
        width: 0.022,
        height: 0.018,
        length: 0.145,
        stroke: 0.01,
        kg: 0.04,
      }),
      keys,
      pedals: [
        {
          name: "damperPedal",
          x: 0.09,
          y: -0.64,
          z: 0.095,
          part: AutoMovieArchetypeKeyBank.pedal({
            width: 0.047,
            thickness: 0.012,
            depth: 0.115,
            travel: 30,
            kg: 0.35,
          }),
        },
      ],
    });
  readObjects(
    { ordered: bank(slots), reordered: bank([slots[2]!, slots[0]!, slots[1]!]) },
    ({ site, compiler }) => {
      // Both default matters have a contact and a sound of their own.
      const matters = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "ordered" },
          { type: "substances" },
        ),
      );
      assert.deepEqual(Object.keys(matters).sort(), ["plastic", "steel"]);
      for (const [name, { acoustic }] of Object.entries(matters))
        assert.ok(acoustic, `${name} is silent`);

      const played = { A0: 0.01, damperPedal: 30 };
      // The middle of the plate's top lies 6 mm above its hinge and 57.5 mm in front of it.
      const [sine, cosine] = [0.5, Math.sqrt(0.75)] as const;
      for (const id of ["ordered", "reordered"]) {
        assertTriple(site(id, "A0").at, [-0.023, 0.018, 0], `${id}: A0 at rest`);
        assertTriple(site(id, "A0", played).at, [-0.023, 0.008, 0], `${id}: A0 pressed`);
        assertTriple(site(id, "B0", played).at, [0, 0.018, 0], `${id}: B0 stays`);
        assertTriple(site(id, "C1", played).at, [0.023, 0.018, 0], `${id}: C1 stays`);
        assertTriple(
          site(id, "damperPedal", played).at,
          [
            0.09,
            -0.64 + 0.006 * cosine - 0.0575 * sine,
            0.095 + 0.006 * sine + 0.0575 * cosine,
          ],
          `${id}: pedal down`,
        );
      }
    },
  );
});
