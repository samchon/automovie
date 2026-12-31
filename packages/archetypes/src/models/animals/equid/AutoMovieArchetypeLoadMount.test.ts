import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeLoadMount } from "./AutoMovieArchetypeLoadMount";

test("keeps paired loads independently bound", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(AutoMovieArchetypePart.model("equid-load-mount", root)));

  const leftPack = AutoMovieArchetypeLoadMount.loadBox({
    length: 0.45,
    height: 0.35,
    thickness: 0.2,
    kg: 12,
  });
  const rightPack = AutoMovieArchetypeLoadMount.loadBox({
    length: 0.45,
    height: 0.35,
    thickness: 0.2,
    kg: 12,
  });
  const heavierRight = AutoMovieArchetypeLoadMount.loadBox({
    length: 0.45,
    height: 0.35,
    thickness: 0.2,
    kg: 18,
  });

  const baseMount = (
    options: Partial<
      Pick<
        AutoMovieArchetypeLoadMount.IParams,
        "leftLoad" | "rightLoad" | "halfSpan" | "totalKg"
      >
    >,
  ): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeLoadMount.part({
        halfSpan: options.halfSpan ?? 0.28,
        padLength: 0.55,
        leftLoad: options.leftLoad,
        rightLoad: options.rightLoad,
        totalKg: options.totalKg,
      }),
    );

  try {
    requireArchetypeFixture(
      session.add(
        AutoMovieArchetypePart.model(
          "equid-load-mount",
          baseMount({ leftLoad: leftPack, rightLoad: rightPack }),
        ),
      ),
    );
    // Identical paired loads produce no root change.
    assert.equal(changes(baseMount({ leftLoad: leftPack, rightLoad: rightPack })), false);

    // Selecting only one side, swapping one side's mass, leaving both open for detached staging,
    // or resizing species span each declare a distinct mount root.
    for (const next of [
      () => baseMount({ leftLoad: leftPack }),
      () => baseMount({ rightLoad: rightPack }),
      () => baseMount({}),
      () => baseMount({ leftLoad: leftPack, rightLoad: heavierRight }),
      () => baseMount({ leftLoad: leftPack, rightLoad: heavierRight, halfSpan: 0.34 }),
      () =>
        baseMount({
          leftLoad: AutoMovieArchetypePart.use(leftPack, { seed: 7 }),
          rightLoad: AutoMovieArchetypePart.use(rightPack, { seed: 11 }),
        }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});

for (const [name, mount] of [
  ["create", AutoMovieArchetypeLoadMount.create],
  ["part", AutoMovieArchetypeLoadMount.part],
] as const)
test(`${name} poses paired left and right loads independently and preserves detached load mass`, () => {
  const leftPack = AutoMovieArchetypeLoadMount.loadBox({
    length: 0.45,
    height: 0.35,
    thickness: 0.2,
    kg: 12,
  });
  const rightPack = AutoMovieArchetypeLoadMount.loadBox({
    length: 0.45,
    height: 0.35,
    thickness: 0.2,
    kg: 18,
  });
  const paired = mount({
    halfSpan: 0.28,
    padLength: 0.55,
    leftLoad: leftPack,
    rightLoad: rightPack,
  });
  const leftOnly = mount({
    halfSpan: 0.28,
    padLength: 0.55,
    leftLoad: leftPack,
  });
  const rightOnly = mount({ halfSpan: 0.28, padLength: 0.55, rightLoad: rightPack });
  const fixture = openPartFixture({
    paired,
    leftOnly,
    rightOnly,
    detachedRight: rightPack,
  });
  try {
    assert.ok(Math.abs(fixture.weigh("paired").mass - 30) <= 1e-6);
    assert.ok(Math.abs(fixture.weigh("leftOnly").mass - 12) <= 1e-6);
    assert.ok(Math.abs(fixture.weigh("rightOnly").mass - 18) <= 1e-6);
    assert.ok(Math.abs(fixture.weigh("detachedRight").mass - 18) <= 1e-6);
    for (const id of ["paired", "leftOnly", "rightOnly"]) {
      const contacts = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "affordances" },
      ));
      const face = (key: string, width: number, depth: number) => {
        const site = contacts.find((entry) => entry.id === key);
        assert.ok(site && site.surface?.type === "patch", key);
        assert.deepEqual(site.holds, {}, key);
        assert.equal(site.surface.outline.length, 4);
        for (const { x, z } of site.surface.outline) {
          assertNear(Math.abs(x), width / 2, key);
          assertNear(Math.abs(z), depth / 2, key);
        }
        return site.frame.translation;
      };
      assert.deepEqual(face("pad", 0.56, 0.55), { x: 0, y: 0, z: 0 });
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const key = side + "LoadGrip";
        if (id !== "paired" && id !== side + "Only") {
          assert.ok(!contacts.some((entry) => entry.id === key), key);
          continue;
        }
        const { x, y, z } = face(key, 0.45, 0.35);
        assertTriple([x, y, z], [sign * 0.48, 0, 0], key);
        assertTriple(fixture.port(id, side + "Outer").out, [sign, 0, 0], key);
      }
    }
    assertTriple(fixture.port("paired", "leftOuter").at, [0.48, 0, 0], "left outer");
    assertTriple(fixture.port("paired", "rightOuter").at, [-0.48, 0, 0], "right outer");
    assertTriple(fixture.port("leftOnly", "rightMount").at, [-0.28, 0, 0], "open right mount");
    assertTriple(fixture.port("rightOnly", "leftMount").at, [0.28, 0, 0], "open left mount");
    assertTriple(fixture.port("leftOnly", "leftOuter").at, [0.48, 0, 0], "left load alone");
    assertTriple(fixture.port("rightOnly", "rightOuter").at, [-0.48, 0, 0], "right load alone");
  } finally {
    fixture.close();
  }
  assertHighDetailKeeps({ paired });
});
