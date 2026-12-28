import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";

const { exposure: REF_EXP, tipDiameter: REF_TIP, mass: REF_MASS } = CARE_INPUTS.lipstick;
const BASE_PARAMS = { exposure: REF_EXP, tipDiameter: REF_TIP, kg: REF_MASS } as const;

describe("AutoMovieArchetypeLipstick", (): void => {
  test("runs the bullet out of the case's far end, applied by its tip along +Z", (): void => {
    const sizes = [
      {},
      { exposure: 0.008 },
      { exposure: 0.02, tipDiameter: 0.009, width: 0.018, caseLength: 0.09, baseLength: 0.03 },
    ];
    const fixture = openPartFixture(
      Object.fromEntries(
        sizes.map((size, i) => [
          `l${i}`,
          AutoMovieArchetypeLipstick.part({ ...BASE_PARAMS, ...size }),
        ]),
      ),
    );
    try {
      sizes.forEach((_, seed) => {
        const ref = { type: "reference", target: "part-model", id: `l${seed}` } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const casing = archetypeExtent(reader, "z", partsOf("case"));
        const bullet = archetypeExtent(reader, "z", partsOf("bullet"));
        assert.ok(Math.abs(bullet.low - casing.high) <= 1e-12 && bullet.size < casing.size, `${seed} bullet out of the case's end`);
        assert.ok(archetypeExtent(reader, "x", partsOf("bullet")).size < archetypeExtent(reader, "x", partsOf("case")).size, `${seed} slimmer than its case`);
        const face = affordances.find((a) => a.id === "face")!;
        assert.ok(Math.abs(face.frame.translation.z - bullet.high) <= 1e-12, `${seed} at the tip`);
        assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, `${seed} along +Z`);
      });
    } finally {
      fixture.close();
    }
  });

  test("pinches the case over its whole length", (): void => {
    const fixture = openPartFixture({ stick: AutoMovieArchetypeLipstick.part(BASE_PARAMS) });
    try {
      const ref = { type: "reference", target: "part-model", id: "stick" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const caseParts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "case" || id.startsWith("case:"));
      const casing = archetypeExtent(reader, "z", caseParts);
      const grip = affordances.find((a) => a.id === "grip");
      assert.ok(grip !== undefined && grip.surface?.type === "line");
      const gripLen: number = Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x);
      assert.ok(Math.abs(grip.frame.translation.z - (casing.low + casing.high) / 2) <= 1e-12, "at the case's middle");
      assert.ok(Math.abs(gripLen - casing.size) <= 1e-12, "the whole case");
      assert.ok(Math.abs(2 * grip.surface.radius - archetypeExtent(reader, "x", caseParts).size) <= 1e-12, "across the case");
    } finally {
      fixture.close();
    }
  });
});
