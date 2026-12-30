import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeKeyBank } from "./AutoMovieArchetypeKeyBank";

test("KeyField keeps keyed overrides when cap width, spacing and order change", () => {
  const session = new AutoMovieCompiler();
  const make = (width: AutoMovieArchetypeKeyBank.Measure, x: number, reverse: boolean) => {
    const keys = [
      { key: "left", x: -0.018, y: 0.005, values: { dip: 0.008 }, seed: 11 },
      { key: "right", x, z: 0.025, values: { dip: 0.012 }, seed: 22 },
    ];
    const bank = AutoMovieArchetypeKeyBank.create({
      bedDepth: 0.15, bedWidth: 0.1, keys: reverse ? keys.reverse() : keys,
      keyPart: A.use(AutoMovieArchetypeKeyBank.key({
        height: 0.014, length: 0.1, width, stroke: { dimension: "dip" }, kg: 0.04,
      }), { draw: { family: "key", units: { dip: "m" } } }),
    });
    assert.deepEqual(bank.uses.keys?.copies, keys.map(({ key, seed, values }) => ({ key, seed, values })));
    return portSites(bank);
  };
  try {
    for (const [width, x, reverse] of [
      [0.02, 0.018, false], [0.022, 0.018, false], [0.022, 0.025, false],
      [0.022, 0.025, true], [0.02, 0.018, false],
    ] as const) {
      const bank = make(width, x, reverse);
      const result = readPartProducts(session, bank, { left: 0.008 });
      assert.deepEqual(result.errors, []);
      assert.deepEqual(result.controls, { left: 0.008, right: 0 });
      assertTriple(result.ports!["site:left"]!.xyz, [-0.018, 0.011, 0], "pressed");
      assertTriple(result.ports!["site:right"]!.xyz, [x, 0.014, 0.025], "neighbor");
      assert.ok(Math.abs(result.bounds!.size.x - (0.018 + x + width)) < 1e-9);
      assert.ok(Math.abs(result.weight!.mass - 0.08) < 1e-9);
    }
    const bank = make(0.02, 0.018, false);
    const rejected = readPartProducts(session, AutoMovieArchetypeKeyBank.create({
      bedDepth: 0.15, bedWidth: 0.1,
      keyPart: AutoMovieArchetypeKeyBank.key({ height: 0.014, length: 0.1, width: 0.02, stroke: 0.01, kg: 0.04 }),
      keys: [{ key: "left", x: -0.02 }, { key: "right", x: 0.02 }, { key: "left", x: 0 }],
    }));
    assert.ok(rejected.errors.some((error) => error.kind === "duplicate" && error.value === "left"));
    const restored = readPartProducts(session, bank, { right: 0.012 });
    assert.deepEqual(restored.errors, []);
    assertTriple(restored.ports!["site:right"]!.xyz, [0.018, 0.002, 0.025], "restored key");
    assertTriple(restored.ports!["site:left"]!.xyz, [-0.018, 0.019, 0], "restored sibling");
  } finally {
    session.close();
  }
});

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

test("a weighted bank allocates its stated mass to two caps and an independently hinged pedal", () => {
  const session = new AutoMovieCompiler();
  try {
    const drawing = {
      type: "finish",
      bodies: [{ form: { type: "block", unit: "shortest", edge: 0.16, cut: true } }],
    } as const;
    const key = AutoMovieArchetypeKeyBank.key({
      width: 0.02, height: 0.015, length: 0.1, stroke: 0.009,
      material: "oak", weight: { type: "allocated", share: 1 }, kg: 0.08, drawing,
    });
    const pedal = AutoMovieArchetypeKeyBank.pedal({
      width: 0.04, thickness: 0.01, depth: 0.12, travel: 8,
      material: "brass", weight: { type: "allocated", share: 6 }, kg: 0.44, drawing,
    });
    const cap = key.uses.cap!.part;
    const plate = pedal.uses.plate!.part;
    assert.ok(cap.type === "leaf" && plate.type === "leaf");
    assert.deepEqual(cap.element, {
      shape: { type: "box", width: 0.02, height: 0.015, depth: 0.1 },
      material: "oak", weight: { type: "allocated", share: 1 },
    });
    assert.deepEqual(plate.element, {
      shape: { type: "box", width: 0.04, height: 0.01, depth: 0.12 },
      material: "brass", weight: { type: "allocated", share: 6 },
    });
    assert.deepEqual(cap.drawing, drawing);
    assert.deepEqual(plate.drawing, drawing);
    const bank = AutoMovieArchetypeKeyBank.create({
      bedDepth: 0.12, bedWidth: 0.08, keyPart: key, totalKg: 0.5,
      keys: [{ key: "first", x: -0.014, detail: "high" }, { key: "second", x: 0.014, detail: "low" }],
      pedals: [{ name: "sustain", x: 0.05, y: -0.6, z: 0.1, part: pedal }],
    });
    assert.deepEqual(bank.uses.keys!.copies, [
      { key: "first", detail: "high" }, { key: "second", detail: "low" },
    ]);
    const result = readPartProducts(session, portSites(bank), { first: 0.009, sustain: 8 });
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.controls, { first: 0.009, second: 0, sustain: 8 });
    assertTriple(result.ports!["site:first"]!.xyz, [-0.014, 0.006, 0], "pressed cap");
    assertTriple(result.ports!["site:second"]!.xyz, [0.014, 0.015, 0], "idle cap");
    assert.ok(Math.abs(result.weight!.mass - 0.5) < 1e-9);
    const masses = Object.values(result.masses!).filter((mass) => mass > 0).sort((a, b) => a - b);
    assert.deepEqual(masses, [0.0625, 0.0625, 0.375]);
  } finally {
    session.close();
  }
});
