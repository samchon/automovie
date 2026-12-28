import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBook } from "../household/AutoMovieArchetypeBook";
import { AutoMovieArchetypePhone } from "../instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypeWatch } from "../instrument/AutoMovieArchetypeWatch";
import { AutoMovieArchetypeBanknote } from "./AutoMovieArchetypeBanknote";
import { AutoMovieArchetypePaper } from "./AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";

/** Models with their glossiest part and their dullest one. */
const FINISHED: readonly [string, IAutoMoviePartAssembly, string, string][] = [
  ["paperSheet", AutoMovieArchetypePaper.part({ format: "sheet" }), "sheet", "sheet"],
  ["foldedMap", AutoMovieArchetypePaper.part({ format: "foldedMap" }), "map", "panel1"],
  ["banknote", AutoMovieArchetypeBanknote.part({}), "note", "note"],
  ["book", AutoMovieArchetypeBook.part({}), "frontCover", "front"],
  [
    "pen",
    AutoMovieArchetypePen.part({
      clickButton: { length: 0.01, diameter: 0.005, travel: 0.004 },
    }),
    "clickButton",
    "barrel",
  ],
  ["phone", AutoMovieArchetypePhone.part({ model: "iphone16" }), "glass", "receiver"],
  ["spectacles", AutoMovieArchetypeSpectacles.part({}), "lensLeft", "leftNosePad"],
  [
    "watch",
    AutoMovieArchetypeWatch.part({
      crownDiameter: 0.005,
      crownSide: "right",
      minuteLength: 0.012,
    }),
    "buckle",
    "strap",
  ],
];

test("each small thing states the finish of all its parts, from its glossiest to its dullest", (): void => {
  const fixture = openPartFixture(
    Object.fromEntries(FINISHED.map(([name, part]) => [name, part])),
  );
  try {
    for (const [name, , glossy, dull] of FINISHED) {
      const ref = { type: "reference", target: "part-model", id: name } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const byMat = new Map(scene.materials.map((m) => [m.id, m.roughness]));
      const finishes = new Map<string, number>();
      for (const part of scene.parts) {
        const roughness: number | undefined =
          part.material !== null ? byMat.get(part.material) : undefined;
        assert.ok(roughness !== undefined && roughness > 0 && roughness < 1, `${name} ${part.id}`);
        const base: string = part.id.split(":")[0]!;
        if (!finishes.has(base)) finishes.set(base, roughness);
      }
      assert.equal(finishes.get(glossy), Math.min(...finishes.values()), `${name} ${glossy}`);
      assert.equal(finishes.get(dull), Math.max(...finishes.values()), `${name} ${dull}`);
    }
  } finally {
    fixture.close();
  }
});
