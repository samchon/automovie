import { test } from "vitest";

import { assertTriple } from "../../../test/archetypes/assertTriple";
import { assertObjectPart } from "../../../test/parts/assertObjectPart";
import { assertRoundMass } from "../../../test/parts/assertRoundMass";
import { readObjects } from "../../../test/parts/readObjects";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";

test("stands a forest axe on its head at the printed size and mass", () =>
  assertObjectPart(AutoMovieArchetypeForestAxe.part(), { kg: 1.2, size: [0.03, 0.65, 0.163] }));

test("keeps the printed head of 0.9 kg on a longer handle", () =>
  readObjects({ axe: AutoMovieArchetypeForestAxe.part({ length: 0.8 }) }, ({ site, weigh }) => {
    assertRoundMass(weigh("axe").mass - 0.9, 800 * Math.PI * 0.015 * 0.015 * (0.8 - 0.09));
    // The poll stands 20 mm behind the handle.
    assertTriple(site("axe", "edge").at, [0, 0.045, 0.163 - 0.035], "edge");
    assertTriple(site("axe", "edge").out, [0, 0, 1], "the way it cuts");
    assertTriple(site("axe", "grip").at, [0, (0.09 + 0.8) / 2, 0], "handle");
  }));
