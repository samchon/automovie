import type {
  IAutoMovieAffordance,
  IAutoMovieModelPublication,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeLadder } from "./AutoMovieArchetypeLadder";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const LEANING: AutoMovieArchetypeLadder.IParams = {
  location: {
    file: "src/models/architecture/structure/AutoMovieArchetypeLadder.test.ts",
    line: 14,
    column: 1,
  },
  kind: "leaning",
  rungs: 8,
  spacing: 0.3,
  width: 0.35,
  rungDiameter: 0.03,
  mass: 1,
};

function build(
  params: AutoMovieArchetypeLadder.IParams = LEANING,
): IAutoMovieModelPublication.IRest {
  return requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeLadder.create(params)),
  ).model;
}

function site(
  ladder: IAutoMovieModelPublication.IRest,
  id: string,
): IAutoMovieAffordance {
  const found = ladder.affordances.find((candidate) => candidate.id === id);
  assert.ok(found, id);
  return found;
}

test("spaces every rung one spacing up the rails from the one below at the 1:4 leaning ratio", (): void => {
  const ladder = build();
  const at = (k: number): IAutoMovieVector3 => site(ladder, `rung${k}`).frame.translation;
  for (let k = 1; k <= 8; ++k) {
    const pos: IAutoMovieVector3 = at(k);
    // 29 CFR 1926.1053(b)(5)(i): foot one quarter of working length from the wall.
    assert.ok(Math.abs(pos.z + (k * 0.3) / 4) <= 1e-12, `rung ${k} lean`);
    assert.ok(Math.abs(Math.hypot(pos.y, pos.z) - k * 0.3) <= 1e-12, `rung ${k} distance`);
    if (k >= 2) {
      const step: IAutoMovieVector3 = { x: pos.x - at(k - 1).x, y: pos.y - at(k - 1).y, z: pos.z - at(k - 1).z };
      assert.ok(Math.abs(Math.hypot(step.x, step.y, step.z) - 0.3) <= 1e-12, `rung ${k}`);
    }
  }
});

test("sets each rail outside the rung's clear width on its own side and keeps a fixed ladder plumb", (): void => {
  const ladder = build();
  for (const [side, sign] of [
    ["leftRail", 1],
    ["rightRail", -1],
  ] as const) {
    const rail = site(ladder, side);
    assert.ok(Math.abs(rail.frame.translation.x - sign * (0.35 / 2 + 0.015)) <= 1e-12, side);
    assert.ok(Math.abs((rail.length ?? NaN) - 9 * 0.3) <= 1e-12, `${side} length`);
  }
  const fixed = build({ ...LEANING, kind: "fixed", width: 0.45, rungs: 4 });
  assert.ok(Math.abs(site(fixed, "rung4").frame.translation.y - 1.2) <= 1e-12);
  assert.ok(Math.abs(site(fixed, "rung4").frame.translation.z) <= 1e-12);
});

test("reports fewer than 2, more than 30 or a fractional number of rungs", (): void => {
  for (const rungs of [1, 31, 2.5]) {
    const faulty = compiler.model.compile(
      AutoMovieArchetypeLadder.create({ ...LEANING, rungs }),
    );
    const faults = requireDrawnFaults(faulty, `${rungs} rungs`);
    assert.ok(
      faults.some((error) => error.segments.at(-1) === "rungs"),
      `${rungs} rungs`,
    );
  }
});

test("builds a stated width and spacing outside OSHA 1910.23(b)'s and reports a width of zero", (): void => {
  for (const kind of ["leaning", "fixed"] as const) {
    const ladder = build({ ...LEANING, kind, width: 0.2, spacing: 0.4 });
    assert.ok(Math.abs(site(ladder, "leftRail").frame.translation.x - (0.2 / 2 + 0.015)) <= 1e-12, kind);
    assert.ok(Math.abs((site(ladder, "leftRail").length ?? NaN) - 9 * 0.4) <= 1e-12, kind);
    const faults = requireDrawnFaults(
      compiler.model.compile(AutoMovieArchetypeLadder.create({ ...LEANING, kind, width: 0 })),
      kind,
    );
    assert.ok(faults.some((error) => error.segments.at(-1) === "width"), kind);
  }
});
