import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { SPORT_INPUTS } from "../../../executable/cases/internal/SPORT_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypePuttingGreen } from "./AutoMovieArchetypePuttingGreen";

/** The turf's pieces round the hole. */
const TURF: string[] = Array.from({ length: 16 }, (_, i): string => `turf-${i}`);

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

describe("AutoMovieArchetypePuttingGreen", (): void => {
  test("lays the turf level with the green, the drawn side square, the green's surface its size", (): void => {
    for (const [seed, size] of [[0, 6], [4, 10]] as const) {
      const green = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePuttingGreen.create({ ...SPORT_INPUTS.puttingGreen, side: size, location: { file: "src/models/sport/field/AutoMovieArchetypePuttingGreen.test.ts", line: 19, column: 150 } }, seed)));
      const reader = requireArchetypeFixture(compiler.model.prepare(green, { tables: ["extent"], sites: [] }));
      const side: number = size;
      const { min: left, max: right } = requireArchetypeFixture(reader.read({ type: "extent", state: {}, parts: TURF, along: { x: 1, y: 0, z: 0 } }));
      const { min: back, max: front } = requireArchetypeFixture(reader.read({ type: "extent", state: {}, parts: TURF, along: { x: 0, y: 0, z: 1 } }));
      near(right - left, side, `${seed} turf across X`);
      near(front - back, side, `${seed} turf across Z`);
      near(requireArchetypeFixture(reader.read({ type: "extent", state: {}, parts: TURF, along: { x: 0, y: 1, z: 0 } })).max, 0, `${seed} turf level with the green`);
      const surface = green.model.affordances.find((site) => site.id === "green")!;
      near(surface.width!, side, `${seed} green's width`);
      near(surface.depth!, side, `${seed} green's depth`);
      near(surface.frame.translation.y, 0, `${seed} green's surface on the turf`);
    }
  });
});
