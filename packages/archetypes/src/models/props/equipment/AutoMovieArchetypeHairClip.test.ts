import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHairClip } from "./AutoMovieArchetypeHairClip";

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;
const names = (nodes: readonly { readonly id: string }[] = []): string[] =>
  nodes.map(({ id }) => id).sort();

const { REFERENCE } = AutoMovieArchetypeHairClip;

describe("AutoMovieArchetypeHairClip", () => {
  test("parts a pin and widens a headband only by a stated way", () => {
    for (const make of [
      (spread?: number) =>
        AutoMovieArchetypeHairClip.create({
          kind: "bobbyPin",
          ...REFERENCE.bobbyPin,
          ...(spread === undefined ? {} : { spread }),
        }),
      (spread?: number) =>
        AutoMovieArchetypeHairClip.create({
          kind: "headband",
          ...REFERENCE.headband,
          ...(spread === undefined ? {} : { spread }),
        }),
    ]) {
      assert.equal(make().bends, undefined);
      const springy = make(0.004);
      assert.ok(compiles(springy));
      assert.deepEqual(names(springy.bends), ["spreadBend"]);
      assert.deepEqual(names(springy.rig?.channels), ["spread"]);
    }
  });

  test("shapes each fastener by its stated build", () => {
    const claw = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHairClip.create({
          kind: "clawClip",
          ...REFERENCE.clawClip,
          build: {
            leftTeeth: [-0.45, -0.15, 0.15, 0.45],
            rightTeeth: [-0.3, 0, 0.3],
            barrel: 1.5,
          },
        }),
      ),
    );
    const features = requireArchetypeFixture(
      compiler.model.product(claw, { type: "features" }),
    );
    const teeth: string[] = [
      ...new Set(
        features
          .map(({ source }) => source.path[0]!)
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

    const pin = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHairClip.create({
          kind: "bobbyPin",
          ...REFERENCE.bobbyPin,
          build: {
            crimps: [
              { along: 0.4, inward: 0 },
              { along: 0.6, inward: 1 },
              { along: 1, inward: 0.5 },
            ],
          },
        }),
      ),
    );
    assert.ok(publishedParts({ compiler, publication: pin }, "wire").length > 0);
    const shortCrimps = compiler.model.compile(
      AutoMovieArchetypeHairClip.create({
        kind: "bobbyPin",
        ...REFERENCE.bobbyPin,
        build: { crimps: [{ along: 0.04, inward: 0 }] },
      }),
    );
    requireDrawnFaults(shortCrimps, "bobbyPin build crimps");

    const rise = (closing?: number): number => {
      const built = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeHairClip.create({
            kind: "headband",
            ...REFERENCE.headband,
            ...(closing === undefined ? {} : { build: { closing } }),
          }),
        ),
      );
      const wear = built.model.affordances.find(({ id }) => id === "wear")!;
      const tip = built.model.affordances.find(({ id }) => id === "leftTip")!;
      return wear.frame.translation.y - tip.frame.translation.y;
    };
    assert.ok(rise(35) > rise(), `${rise(35)} over ${rise()}`);
  });
});
