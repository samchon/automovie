import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../internal/test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeShield } from "./AutoMovieArchetypeShield";

const KINDS: readonly AutoMovieArchetypeShield.Kind[] = ["buckler", "round", "strapped"];

test("sets the grip bar against the board's back", (): void => {
  for (const kind of KINDS) {
    const shield = requireArchetypeFixture(AutoMovieArchetypeShield.create({ kind }, 1));
    assert.ok(Math.abs(archetypeExtent(shield, "z", ["grip"]).high - archetypeExtent(shield, "z", ["board"]).low) <= 1e-12, kind);
  }
});

test("slings the shield from behind its backmost grip or strap", (): void => {
  for (const kind of KINDS) {
    const shield = requireArchetypeFixture(AutoMovieArchetypeShield.create({ kind }, 4));
    assert.ok(shield.affordance("slung").frame.translation.z <= archetypeExtent(shield, "z").low + 1e-12, kind);
  }
});

test("draws a buckler and a round shield inside their cited diameters and weights over 200 seeds", (): void => {
  const { INCH, OUNCE, POUND } = AutoMovieArchetypeUnits;
  const shield = archetypeDrawOnce((kind: "buckler" | "round", seed: number) => requireArchetypeFixture(AutoMovieArchetypeShield.create({ kind }, seed)));
  const board = (kind: "buckler" | "round") => (seed: number): number => archetypeExtent(shield(kind, seed), "y", ["board"]).size;
  assert.deepEqual(
    archetypeBandSweep([
      { name: "buckler diameter", minimum: 17.5 * INCH, maximum: 20.75 * INCH, source: "Wallace Collection A315, A316", measure: board("buckler"), tolerance: 1e-6 },
      {
        name: "buckler mass",
        minimum: 3 * POUND + 7 * OUNCE,
        maximum: 3 * POUND + 13 * OUNCE,
        source: "Wallace Collection A315, A316",
        measure: (seed: number): number => shield("buckler", seed).body.mass,
        tolerance: 1e-6,
      },
      { name: "round shield diameter", minimum: 0.75, maximum: 0.9, source: "Viking Age round shields", measure: board("round"), tolerance: 1e-6 },
    ]),
    [],
  );
});
