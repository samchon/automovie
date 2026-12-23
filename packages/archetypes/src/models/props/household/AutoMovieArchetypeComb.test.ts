import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";

describe("AutoMovieArchetypeComb", (): void => {
  test("hangs the teeth under the spine and holds the spine sideways along its whole length", (): void => {
    for (const seed of [0, 1, 2]) {
      const comb = prepareStationery(AutoMovieArchetypeComb.create({ location: { file: "src/models/props/household/AutoMovieArchetypeComb.test.ts", line: 13, column: 38 }, ...CARE_INPUTS.comb }, seed));
      const spine = archetypeExtent(comb.reader, "y", ["spine"]);
      const row = comb.model.parts.map(({ id }) => id).filter((id) => id.startsWith("tooth-"));
      assert.ok(row.length > 1, "single teeth");
      const teeth = archetypeExtent(comb.reader, "y", row);
      assert.ok(Math.abs(teeth.high - spine.low) <= 1e-12, "the teeth meet the spine");
      assert.ok(Math.abs(teeth.low) <= 1e-12, "the tooth tips rest on Y zero");
      const grip = stationerySite(comb.model, "grip");
      const z = archetypeExtent(comb.reader, "z");
      assert.ok(Math.abs(grip.frame.translation.y - (spine.low + spine.high) / 2) <= 1e-12);
      assert.ok(Math.abs((grip.length ?? 0) - z.size) <= 1e-12);
      assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(comb.reader, "x", ["spine"]).size) <= 1e-12);
    }
  });

  test("cuts as many teeth between both ends as leave the stated gap open", (): void => {
    const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeComb.create({
      location: { file: "src/models/props/household/AutoMovieArchetypeComb.test.ts", line: 32, column: 73 },
      length: 0.18, width: 0.05, thickness: 0.004, mass: 0.03,
      toothHeight: 0.03, toothWidth: 0.0022, toothGap: 0.0028, toothThickness: 0.002,
    })));
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
    const row = publication.model.parts.map(({ id }) => id).filter((id) => id.startsWith("tooth-"));
    // 177.8 mm hold 35 whole steps of 5 mm.
    assert.equal(row.length, 36);
    const spans = row
      .map((id) => archetypeExtent(reader, "z", [id]))
      .sort((left, right) => left.low - right.low);
    assert.ok(Math.abs(spans[0]!.low) <= 1e-12 && Math.abs(spans.at(-1)!.high - 0.18) <= 1e-12, "a tooth at each end");
    spans.slice(1).forEach((tooth, index) => {
      const gap = tooth.low - spans[index]!.high;
      assert.ok(gap >= 0.0028 - 1e-12 && gap < 0.0028 + 0.005 / 35, `gap ${gap}`);
    });
  });

  test("combs with the tooth tips: the face points down at Y zero, half way along", (): void => {
    const comb = prepareStationery(AutoMovieArchetypeComb.create({ location: { file: "src/models/props/household/AutoMovieArchetypeComb.test.ts", line: 27, column: 36 }, ...CARE_INPUTS.comb, length: 0.13 }, 4));
    const face = stationerySite(comb.model, "face");
    assert.ok(Math.abs(face.frame.translation.z - 0.065) <= 1e-12 && face.frame.translation.y === 0);
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).y + 1) <= 1e-12);
    assert.equal(face.length, 0.13);
  });
});
