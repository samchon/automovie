import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHairClip } from "./AutoMovieArchetypeHairClip";

const { REFERENCE } = AutoMovieArchetypeHairClip;

describe("AutoMovieArchetypeHairClip", () => {
  test("shapes each fastener by its stated build", () => {
    const { mass: clawMass, ...clawDims } = REFERENCE.clawClip;
    const { mass: pinMass, ...pinDims } = REFERENCE.bobbyPin;
    const { mass: bandMass, ...bandDims } = REFERENCE.headband;
    const fixture = openPartFixture({
      claw: AutoMovieArchetypeHairClip.part({
        kind: "clawClip",
        ...clawDims,
        kg: clawMass,
        build: {
          leftTeeth: [-0.45, -0.15, 0.15, 0.45],
          rightTeeth: [-0.3, 0, 0.3],
          barrel: 1.5,
        },
      }),
      pin: AutoMovieArchetypeHairClip.part({
        kind: "bobbyPin",
        ...pinDims,
        kg: pinMass,
        build: {
          crimps: [
            { along: 0.4, inward: 0 },
            { along: 0.6, inward: 1 },
            { along: 1, inward: 0.5 },
          ],
        },
      }),
      bandDefault: AutoMovieArchetypeHairClip.part({
        kind: "headband",
        ...bandDims,
        kg: bandMass,
      }),
      bandClosed: AutoMovieArchetypeHairClip.part({
        kind: "headband",
        ...bandDims,
        kg: bandMass,
        build: { closing: 35 },
      }),
    });
    try {
      const clawScene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "claw" },
          { type: "scene" },
        ),
      );
      const teeth: string[] = [
        ...new Set(
          clawScene.parts
            .map(({ id }) => id.split(":")[0]!)
            .filter((id) => id.startsWith("tooth")),
        ),
      ].sort();
      assert.deepEqual(teeth, [
        "toothLeft0",
        "toothLeft1",
        "toothLeft2",
        "toothLeft3",
        "toothRight0",
        "toothRight1",
        "toothRight2",
      ]);

      const pinScene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "pin" },
          { type: "scene" },
        ),
      );
      assert.ok(
        pinScene.parts.some(({ id }) => id === "wire" || id.startsWith("wire:")),
      );

      const rise = (id: string): number => {
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id },
            { type: "affordances" },
          ),
        );
        const wear = affordances.find((a) => a.id === "wear")!;
        const tip = affordances.find((a) => a.id === "leftTip")!;
        return wear.frame.translation.y - tip.frame.translation.y;
      };
      assert.ok(rise("bandClosed") > rise("bandDefault"), `${rise("bandClosed")} over ${rise("bandDefault")}`);
    } finally {
      fixture.close();
    }
  });
});
