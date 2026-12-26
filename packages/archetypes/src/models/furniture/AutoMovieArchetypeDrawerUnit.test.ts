import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeElevator } from "../architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";

const PANEL = { floors: 3, lowest: 0.9, pitch: 0.1, button: 0.03, travel: 0.003 } as const;

/** Models with their glossiest part and their dullest one. */
const FINISHED: readonly [IAutoMovieModelDeclaration<string, string>, string, string][] = [
  [AutoMovieArchetypeDrawerUnit.create({ kind: "chest", mass: 35, height: 0.9 }, 1), "pull", "roof"],
  [AutoMovieArchetypeDrawerUnit.create({ kind: "filingCabinet", mass: 50 }, 1), "pull", "roof"],
  [AutoMovieArchetypeElevator.create({ mass: 750, wall: 0.05, leaf: 0.03, panel: PANEL }, 1), "car-key", "landing-left"],
];

for (const [{ name, parts }, glossy, dull] of FINISHED)
  test(`a ${name} states the finish of all its parts, from the glossiest to the dullest`, (): void => {
    const finishes = new Map(parts.map(({ id, roughness }) => [id, roughness as number]));
    for (const [id, roughness] of finishes) assert.ok(roughness > 0 && roughness < 1, id);
    assert.equal(finishes.get(glossy), Math.min(...finishes.values()), glossy);
    assert.equal(finishes.get(dull), Math.max(...finishes.values()), dull);
  });
