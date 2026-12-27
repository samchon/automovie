import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBook } from "../household/AutoMovieArchetypeBook";
import { AutoMovieArchetypePhone } from "../instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypeWatch } from "../instrument/AutoMovieArchetypeWatch";
import { AutoMovieArchetypeBanknote } from "./AutoMovieArchetypeBanknote";
import { AutoMovieArchetypePaper } from "./AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";

/** Models with their glossiest part and their dullest one. */
const FINISHED: readonly [IAutoMovieModelDeclaration<string, string>, string, string][] = [
  [AutoMovieArchetypePaper.create({ format: "sheet", ...AutoMovieArchetypePaper.REFERENCE.sheet }), "sheet", "sheet"],
  [AutoMovieArchetypePaper.create({ format: "foldedMap", ...AutoMovieArchetypePaper.REFERENCE.foldedMap }), "map", "panel"],
  [AutoMovieArchetypeBanknote.create({}), "note", "note"],
  [AutoMovieArchetypeBook.create(AutoMovieArchetypeBook.REFERENCE), "frontCover", "front"],
  [
    AutoMovieArchetypePen.create({
      ...AutoMovieArchetypePen.REFERENCE,
      clickButton: { length: 0.01, diameter: 0.005, travel: 0.004 },
    }),
    "clickButton",
    "point",
  ],
  [AutoMovieArchetypePhone.create({ model: "iphone16" }), "glass", "microphonePort"],
  [AutoMovieArchetypeSpectacles.create(AutoMovieArchetypeSpectacles.REFERENCE), "lensLeft", "leftNosePad"],
  [
    AutoMovieArchetypeWatch.create({
      ...AutoMovieArchetypeWatch.REFERENCE,
      crownDiameter: 0.005,
      crownSide: "right",
      minuteLength: 0.012,
    }),
    "case",
    "strap",
  ],
];

test("each small thing states the finish of all its parts, from its glossiest to its dullest", (): void => {
  for (const [{ name, parts, lines }, glossy, dull] of FINISHED) {
    const finishes = new Map(parts.map(({ id, roughness }) => [id, roughness as number]));
    for (const [id, roughness] of finishes) assert.ok(roughness > 0 && roughness < 1, `${name} ${id}`);
    assert.equal(finishes.get(glossy), Math.min(...finishes.values()), `${name} ${glossy}`);
    assert.equal(finishes.get(dull), Math.max(...finishes.values()), `${name} ${dull}`);
    assert.ok((lines ?? []).every(({ roughness }) => roughness !== undefined), `${name} lines`);
  }
});
