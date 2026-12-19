import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeLadder } from "./AutoMovieArchetypeLadder";

const LEANING: AutoMovieArchetypeLadder.IParams = {
  kind: "leaning",
  rungs: 8,
  spacing: 0.3,
  width: 0.35,
  rungDiameter: 0.03,
  mass: 1,
};

test("spaces every rung one spacing up the rails from the one below", (): void => {
  const ladder = requireArchetypeFixture(AutoMovieArchetypeLadder.create(LEANING));
  const at = (k: number): IAutoMovieVector3 => ladder.affordance(`rung${k}`).frame.translation;
  for (let k = 2; k <= 8; ++k) {
    const step: IAutoMovieVector3 = { x: at(k).x - at(k - 1).x, y: at(k).y - at(k - 1).y, z: at(k).z - at(k - 1).z };
    assert.ok(Math.abs(Math.hypot(step.x, step.y, step.z) - 0.3) <= 1e-12, `rung ${k}`);
  }
});

test("sets each rail outside the rung's clear width on its own side", (): void => {
  const ladder = requireArchetypeFixture(AutoMovieArchetypeLadder.create(LEANING));
  for (const [side, sign] of [
    ["leftRail", 1],
    ["rightRail", -1],
  ] as const)
    assert.ok(Math.abs(ladder.affordance(side).frame.translation.x - sign * (0.35 / 2 + 0.015)) <= 1e-12, side);
});

test("refuses fewer than 2, more than 30 or a fractional number of rungs", (): void => {
  for (const rungs of [1, 31, 2.5])
    assertArchetypeRefused(
      AutoMovieArchetypeLadder.create({ ...LEANING, rungs }),
      { axis: "rungs", feasible: { kind: "range", minimum: 2, maximum: 30, unit: "", whole: true } },
      `${rungs} rungs`,
    );
});
