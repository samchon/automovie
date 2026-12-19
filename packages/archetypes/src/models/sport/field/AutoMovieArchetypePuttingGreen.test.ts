import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { spanArchetypeParts } from "../../../executable/cases/internal/spanArchetypeParts";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypePuttingGreen } from "./AutoMovieArchetypePuttingGreen";

/** The turf's pieces round the hole. */
const TURF: string[] = Array.from({ length: 16 }, (_, i): string => `turf-${i}`);

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

describe("AutoMovieArchetypePuttingGreen", (): void => {
  test("lays the turf level with the green, the drawn side square, the green's surface its size", (): void => {
    for (const seed of [0, 4]) {
      const green = requireArchetypeFixture(AutoMovieArchetypePuttingGreen.create({}, seed));
      const side: number = green.dimensions.side!;
      const [left, right] = spanArchetypeParts(green, TURF, { x: 1, y: 0, z: 0 });
      const [back, front] = spanArchetypeParts(green, TURF, { x: 0, y: 0, z: 1 });
      near(right - left, side, `${seed} turf across X`);
      near(front - back, side, `${seed} turf across Z`);
      near(spanArchetypeParts(green, TURF, { x: 0, y: 1, z: 0 })[1], 0, `${seed} turf level with the green`);
      const surface = green.affordance("green");
      near(surface.width!, side, `${seed} green's width`);
      near(surface.depth!, side, `${seed} green's depth`);
      near(surface.frame.translation.y, 0, `${seed} green's surface on the turf`);
    }
  });
});
