import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeLadder } from "./AutoMovieArchetypeLadder";

const LEANING: AutoMovieArchetypeLadder.IPartParams = {
  kind: "leaning",
  rungs: 8,
  spacing: 0.3,
  width: 0.35,
  rungDiameter: 0.03,
  mass: 1,
};

test("spaces every rung one spacing up the rails from the one below at the 1:4 leaning ratio", (): void => {
  readPart(AutoMovieArchetypeLadder.part(LEANING), (ladder) => {
    const at = (k: number) => ladder.port(`rung${k}`).at;
    for (let k = 1; k <= 8; ++k) {
      const pos = at(k);
      // 29 CFR 1926.1053(b)(5)(i): foot one quarter of working length from the wall.
      assert.ok(Math.abs(pos[2] + (k * 0.3) / 4) <= 1e-6, `rung ${k} lean`);
      assert.ok(Math.abs(Math.hypot(pos[1], pos[2]) - k * 0.3) <= 1e-6, `rung ${k} distance`);
      if (k >= 2) {
        const prev = at(k - 1);
        assert.ok(
          Math.abs(Math.hypot(pos[0] - prev[0], pos[1] - prev[1], pos[2] - prev[2]) - 0.3) <= 1e-6,
          `rung ${k}`,
        );
      }
    }
  });
});

test("sets each rail outside the rung's clear width on its own side and keeps a fixed ladder plumb", (): void => {
  const fixture = openPartFixture({
    leaning: AutoMovieArchetypeLadder.part(LEANING),
    fixed: AutoMovieArchetypeLadder.part({ ...LEANING, kind: "fixed", width: 0.45, rungs: 4 }),
  });
  try {
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "leaning" },
        { type: "affordances" },
      ),
    );
    for (const [side, sign] of [
      ["leftRail", 1],
      ["rightRail", -1],
    ] as const) {
      const rail = affordances.find(({ id }) => id === side)!;
      const at = fixture.port("leaning", side).at;
      assert.ok(Math.abs(at[0] - sign * (0.35 / 2 + 0.015)) <= 1e-6, side);
      assert.ok(Math.abs(rail.width! - 9 * 0.3) <= 1e-6, `${side} length`);
    }
    const rung4 = fixture.port("fixed", "rung4").at;
    assert.ok(Math.abs(rung4[1] - 1.2) <= 1e-6);
    assert.ok(Math.abs(rung4[2]) <= 1e-6);
  } finally {
    fixture.close();
  }
});

test("builds a stated width and spacing outside OSHA 1910.23(b)'s and reports a width of zero", (): void => {
  for (const kind of ["leaning", "fixed"] as const) {
    const fixture = openPartFixture({
      ladder: AutoMovieArchetypeLadder.part({ ...LEANING, kind, width: 0.2, spacing: 0.4 }),
    });
    try {
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "ladder" },
          { type: "affordances" },
        ),
      );
      const rail = affordances.find(({ id }) => id === "leftRail")!;
      assert.ok(Math.abs(fixture.port("ladder", "leftRail").at[0] - (0.2 / 2 + 0.015)) <= 1e-6, kind);
      assert.ok(Math.abs(rail.width! - 9 * 0.4) <= 1e-6, kind);
    } finally {
      fixture.close();
    }
    refusePart(
      AutoMovieArchetypeLadder.part({ ...LEANING, kind, width: 0 }),
      /positive|width/i,
    );
  }
});

test("honours custom rungDiameter and color in the compiled ladder", (): void => {
  const customColor = "#335577";
  const ladder = prepareArchetype(AutoMovieArchetypeLadder.create({
    kind: "leaning", rungs: 8, spacing: 0.3, width: 0.35, mass: 1,
    rungDiameter: 0.044, color: customColor,
  }));
  assert.ok(Math.abs(ladder.site("leftRail").x - 0.197) <= 1e-6);
  assert.ok(Math.abs(ladder.site("rightRail").x + 0.197) <= 1e-6);
  assert.ok(ladder.model.materials.some(({ baseColor }) => baseColor.hex === customColor));
  const fixture = openPartFixture({
    ladder: AutoMovieArchetypeLadder.part({
      ...LEANING,
      rungDiameter: 0.044,
      color: customColor,
    }),
  });
  try {
    const leftRailX = fixture.port("ladder", "leftRail").at[0];
    assert.ok(Math.abs(leftRailX - (0.35 / 2 + 0.022)) <= 1e-6, `leftRailX=${leftRailX}`);
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "ladder" },
        { type: "scene" },
      ),
    );
    assert.ok(scene.materials.some(({ baseColor }) => baseColor.hex === customColor));
  } finally {
    fixture.close();
  }
});
