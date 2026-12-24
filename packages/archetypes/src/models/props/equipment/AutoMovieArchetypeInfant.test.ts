import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeInfant } from "./AutoMovieArchetypeInfant";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const specimen = { length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1 } as const;

describe("AutoMovieArchetypeInfant", (): void => {
  test("tops the swaddled bundle with the head, the whole infant as long as given", (): void => {
    for (const [length, head] of [
      [0.42, 0.11],
      [0.5, 0.13],
    ] satisfies [number, number][]) {
      const { reader, model: infant } = prepareStationery(AutoMovieArchetypeInfant.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeInfant.test.ts", line: 17, column: 59 },  ...specimen,  length, head }, 1));
      const y = archetypeExtent(reader, "y");
      assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12, `${length} long`);
      assert.ok(Math.abs(archetypeExtent(reader, "y", ["head"]).size - head) <= 1e-12, `${length} head`);
      assert.ok(Math.abs(archetypeExtent(reader, "y", ["bundle"]).high - (length - head)) <= 1e-12, `${length} the head sits on the bundle`);
      assert.ok(Math.abs(stationerySite(infant, "head").frame.translation.y - (length - head / 2)) <= 1e-12, `${length} the head contact at its middle`);
    }
  });

  test("cradles the seat under the bundle and supports the nape and back on its -Z side", (): void => {
    const { reader, model: infant } = prepareStationery(AutoMovieArchetypeInfant.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeInfant.test.ts", line: 27, column: 57 },  ...specimen, }, 3));
    const z = archetypeExtent(reader, "z", ["bundle"]);
    const neck: number = archetypeExtent(reader, "y", ["bundle"]).high;
    const seat = stationerySite(infant, "seat");
    assert.equal(seat.frame.translation.y, 0);
    assert.ok(Math.abs((seat.aperture ?? 0) - z.size) <= 1e-12, "across the bundle");
    for (const id of ["nape", "back"] satisfies ("nape" | "back")[]) assert.ok(Math.abs(stationerySite(infant, id).frame.translation.z - z.low) <= 1e-12, id);
    assert.ok(Math.abs(stationerySite(infant, "nape").frame.translation.y - neck) <= 1e-12, "the nape at the neck");
    const mouth = stationerySite(infant, "mouth").frame.translation;
    assert.equal(mouth.z, archetypeExtent(reader, "z", ["head"]).high);
    assert.ok(mouth.z > 0 && mouth.y > neck, "the mouth on the head's front");
  });
});

test("a head cannot consume the entire length or the entire mass", () => {
  const invalid = compiler.model.compile(AutoMovieArchetypeInfant.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeInfant.test.ts", line: 42, column: 42 },
    ...specimen, head: specimen.length, headMass: specimen.mass,
  }));
  const faults = requireDrawnFaults(invalid);
  for (const name of ["head", "headMass"])
    assert.ok(faults.some(({ segments }) => segments.includes(name)), name);
});
