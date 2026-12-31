import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertDetailNear } from "../../../internal/test/archetypes/assertDetailNear";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCookingPot } from "./AutoMovieArchetypeCookingPot";

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  archetypeFamilyCompiler.model.compile(declaration).success;
const names = (nodes: readonly { readonly id: string }[] = []): string[] =>
  nodes.map(({ id }) => id).sort();

describe("AutoMovieArchetypeCookingPot", () => {
  test("declares a lid that is laid aside as a thing without joints", () => {
    const lid = AutoMovieArchetypeCookingPot.createLid({ diameter: 0.2, mass: 0.3 });
    assert.ok(compiles(lid));
    assert.equal(lid.joints, undefined);
    assert.deepEqual(names(lid.sites), ["lidGrip", "seat"]);
  });

  test("marks a pot's attached lid joint in rig.loose", () => {
    const pot = AutoMovieArchetypeCookingPot.create({
      kind: "stockpot",
      sizes: "specimen",
      diameter: 0.24,
      height: 0.16,
      mass: 2,
      lid: true,
    });
    assert.ok(compiles(pot));
    assert.deepEqual(pot.rig?.loose, [
      { type: "joints", id: "lidLoose", joints: ["lid"] },
    ]);
  });

  test("high detail rolls the rim and shapes the long handle and the knob of a lidded saucepan", () => {
    const { wall, grip, lid } = AutoMovieArchetypeCookingPot.BUILDS.saucepan;
    for (const [diameter, height] of [[0.14, 0.08], [0.24, 0.14]] as const) {
      const points = assertDetailNear(
        (options) => AutoMovieArchetypePart.use(
          AutoMovieArchetypeCookingPot.part({
            kind: "saucepan", diameter, height, kg: 1.5, lid: true,
          }),
          options,
        ),
        ["floor", "wall", "handle", "lid", "lid-lip", "lid-stem", "lid-knob"],
        0.7 * grip,
        [{ lid: [lid.lift] }],
      );
      const span = (part: string) => 2 * Math.max(...points(part).map(({ x, z }) => Math.hypot(x, z)));
      assert.ok(Math.abs(span("wall") - diameter - 0.8 * wall) <= 1e-9, "rolled rim");
      assert.ok(Math.abs(span("lid-knob") - lid.knob.diameter) <= 1e-9, "knob");
      const across = points("handle").map(({ z }) => Math.abs(z));
      assert.ok(Math.abs(Math.max(...across) - grip / 2) <= 1e-9, "full grip");
      const root = Math.min(...points("handle").map(({ x }) => x));
      const neck = points("handle").filter(({ x }) => x <= root + 1e-9).map(({ z }) => z);
      assert.ok(Math.max(...neck) < 0.32 * grip, "waisted at the pot");
    }
  });

  test("high detail rounds the side bars of a stockpot and the lid of its own", () => {
    assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeCookingPot.part({
          kind: "stockpot", diameter: 0.24, height: 0.16, kg: 2,
        }),
        options,
      ),
      ["floor", "wall", "leftHandle", "rightHandle"],
      0.01,
    );
    assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeCookingPot.lid({ diameter: 0.2, kg: 0.3 }),
        options,
      ),
      ["lid", "lid-lip", "lid-stem", "lid-knob"],
      0.015,
    );
  });
});
