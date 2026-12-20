import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../internal/test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeSword } from "./AutoMovieArchetypeSword";

const KINDS: readonly AutoMovieArchetypeSword.Kind[] = ["longsword", "armingSword", "sabre", "katana", "rapier", "dagger", "knife"];

test("ends the point a blade length from the guard, curved or straight", (): void => {
  for (const kind of KINDS) {
    const sword = requireArchetypeFixture(AutoMovieArchetypeSword.create({ kind }, 2));
    const length: number | undefined = sword.dimensions.bladeLength;
    assert.ok(length !== undefined);
    assert.ok(Math.abs(AutoMovieGeometryVector3.length(sword.affordance("point").frame.translation) - length) <= 1e-12, kind);
  }
});

/** Albion Swords' published figures for two longswords and two single-hand swords. */
const ALBION: string = "Albion Swords: Crecy, Regent, Knight, Poitiers";

/** The parts of a blade, from the guard out, and of a hilt. */
const BLADE: string[] = [0, 1, 2, 3, 4, 5].map((k: number): string => `blade-${k}`);
const HILT: string[] = ["guard", "grip", "pommel"];

test("keeps every sword inside its cited dimensions over 200 seeds", (): void => {
  const row = (name: string, minimum: number, maximum: number, source: string, measure: (seed: number) => number): archetypeBandSweep.IRow => ({
    name,
    minimum,
    maximum,
    source,
    measure,
    tolerance: 1e-6,
  });
  const sword = archetypeDrawOnce((kind: AutoMovieArchetypeSword.Kind, seed: number) => requireArchetypeFixture(AutoMovieArchetypeSword.create({ kind }, seed)));
  assert.deepEqual(
    archetypeBandSweep([
      row("longsword length", 1.137, 1.22, ALBION, (s) => archetypeExtent(sword("longsword", s), "y").size),
      row("longsword mass", 1.39, 1.59, ALBION, (s) => sword("longsword", s).body.mass),
      row("longsword balance", 0.1016, 0.13, ALBION, (s) => sword("longsword", s).properties.centerOfMass.y),
      row("arming sword blade", 0.7779, 0.8, ALBION, (s) => archetypeExtent(sword("armingSword", s), "y", BLADE).size),
      row("arming sword hilt", 0.168, 0.1698, ALBION, (s) => archetypeExtent(sword("armingSword", s), "y", HILT).size),
      row("arming sword mass", 1.19, 1.2, ALBION, (s) => sword("armingSword", s).body.mass),
      row("arming sword balance", 0.0857, 0.1143, ALBION, (s) => sword("armingSword", s).properties.centerOfMass.y),
      row("knife length", 0.3016, 0.3016, "Ka-Bar, 11 7/8 in", (s) => archetypeExtent(sword("knife", s), "y").size),
      row("knife mass", 0.32, 0.32, "Ka-Bar, 0.7 lb", (s) => sword("knife", s).body.mass),
      row("sabre blade", 0.83, 0.84, "Pattern 1796 light cavalry sabre", (s) => {
        const at = sword("sabre", s).affordance("point").frame.translation;
        return Math.hypot(at.y, at.z);
      }),
    ]),
    [],
  );
});

test("balances every sword at its cited point above the guard", (): void => {
  for (const kind of KINDS)
    for (const seed of [undefined, 3, 8]) {
      const sword = requireArchetypeFixture(AutoMovieArchetypeSword.create({ kind }, seed));
      const centre = sword.properties.centerOfMass;
      assert.ok(Math.abs(centre.y - sword.dimensions.balance!) <= 1e-6 && Math.abs(centre.x) <= 1e-9, `${kind}@${seed}`);
    }
});

test("edges a curved blade on the outside of its curve", (): void => {
  for (const kind of ["sabre", "katana"] as const) {
    const sword = requireArchetypeFixture(AutoMovieArchetypeSword.create({ kind }));
    const point: number = sword.affordance("point").frame.translation.z;
    const edge = sword.placed("edge", { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }).translation;
    assert.ok(point < 0 && edge.z > point / 2, `${kind}: point ${point}, edge ${edge.z}`);
  }
});

test("turns a reverse grip end for end", (): void => {
  for (const kind of ["dagger", "knife"] as const) {
    const sword = requireArchetypeFixture(AutoMovieArchetypeSword.create({ kind }));
    const middle: number = sword.affordance("grip").frame.translation.y;
    assert.ok(sword.site("grip", 1).translation.y > middle, `${kind} grip`);
    assert.ok(sword.site("reverseGrip", 1).translation.y < middle, `${kind} reverse grip`);
  }
});
