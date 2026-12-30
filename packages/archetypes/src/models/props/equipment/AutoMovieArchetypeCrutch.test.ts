import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MOBILITY_INPUTS } from "../../../executable/cases/internal/MOBILITY_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCrutch } from "./AutoMovieArchetypeCrutch";

/**
 * Walk Easy 445 adult half-cuff forearm crutch: grip to floor 29.8 to 38.0 in,
 * grip to cuff 9.0 in, grip 4.25 in long and 1.5 in across.
 */
const INCH: number = AutoMovieArchetypeUnits.INCH;

describe("AutoMovieArchetypeCrutch", (): void => {
  test("draws the inclined cuff ends at two section sizes", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const cuffSection of [0.006, 0.008]) {
        const model = AutoMovieArchetypeCrutch.create({
          ...MOBILITY_INPUTS.Crutch,
          detail: "high",
          cuffSection,
        }, 1);
        const compiled = requireArchetypeFixture(compiler.model.compile(model));
        const drop = cuffSection * Math.sin(Math.PI / 8);
        assert.ok(Math.abs(compiled.model.dimensions.endOffset! + drop) < 1e-10);
        const scene = requireArchetypeFixture(compiler.model.product(compiled, { type: "scene" }));
        const spans = scene.parts.filter(({ id }) => id.startsWith('["cuff",')).map(({ id }) => id);
        assert.ok(spans.length > 0);
        const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["extent"], sites: [] }));
        const cuff = archetypeExtent(reader, "y", spans);
        assert.ok(Math.abs(cuff.size - 2 * cuffSection) < 1e-8);
      }
    } finally {
      compiler.close();
    }
  });

  test("puts the 4.25 in, 1.5 in handle at the height and the cuff 9 in above it, on a tip at the floor", (): void => {
    const heights = [29.8 * INCH, 34 * INCH, 38 * INCH] as const;
    const fixture = openPartFixture(
      Object.fromEntries(
        heights.map((height, i) => [
          `c${i}`,
          AutoMovieArchetypeCrutch.part({ ...MOBILITY_INPUTS.Crutch, height }),
        ]),
      ),
    );
    try {
      heights.forEach((height, i) => {
        const ref = { type: "reference", target: "part-model", id: `c${i}` } as const;
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const site = (id: string) => {
          const found = affordances.find((a) => a.id === id);
          assert.ok(found, id);
          return found;
        };
        const grip = site("grip");
        assert.ok(Math.abs(grip.frame.translation.y - height) <= 1e-12, `${height} grip height`);
        assert.ok(grip.surface?.type === "line");
        const gripLength: number = Math.abs(
          grip.surface.points[1]!.x - grip.surface.points[0]!.x,
        );
        assert.ok(Math.abs(gripLength - 4.25 * INCH) <= 1e-12, `${height} a 4.25 in handle`);
        assert.ok(Math.abs(2 * grip.surface.radius - 1.5 * INCH) <= 1e-12, `${height} 1.5 in across`);
        const cuff = archetypeExtent(reader, "y", partsOf("cuff"));
        const middle: number = (cuff.low + cuff.high) / 2;
        assert.ok(Math.abs(middle - (height + 9 * INCH)) <= 1e-12, `${height} the cuff 9 in above`);
        const opening = site("cuff");
        assert.ok(Math.abs(opening.frame.translation.y - middle) <= 1e-12, `${height} the opening's centre in the cuff`);
        assert.ok(opening.surface?.type === "patch" && opening.surface.outline.length >= 3, `${height} a clear radius`);
        assert.ok(Math.abs(archetypeExtent(reader, "y").low) <= 1e-12, `${height} on the floor`);
        assert.equal(site("tip").frame.translation.y, 0);
      });
    } finally {
      fixture.close();
    }
  });

  test("closes the half cuff behind the arm and leaves it open toward the handle side", (): void => {
    const fixture = openPartFixture({
      crutch: AutoMovieArchetypeCrutch.part({ ...MOBILITY_INPUTS.Crutch }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "crutch" } as const;
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const z = archetypeExtent(reader, "z", partsOf("cuff"));
      const x = archetypeExtent(reader, "x", partsOf("cuff"));
      const post = archetypeExtent(reader, "z", partsOf("cuffPost"));
      assert.ok(z.low >= post.low - 1e-12, "the chords run from the post toward +Z, not behind it");
      assert.ok(Math.abs(x.low + x.high) <= 1e-12, "a half ring symmetric about the shaft");
      assert.ok(x.size > z.size, "wider than deep: half a ring");
    } finally {
      fixture.close();
    }
  });

  test("stands a stated handle past the read crutch's 38 in", (): void => {
    const fixture = openPartFixture({
      high: AutoMovieArchetypeCrutch.part({ ...MOBILITY_INPUTS.Crutch, height: 40 * INCH }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "high" } as const;
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const grip = affordances.find((a) => a.id === "grip");
      assert.ok(grip !== undefined);
      assert.ok(Math.abs(grip.frame.translation.y - 40 * INCH) <= 1e-12);
    } finally {
      fixture.close();
    }
  });
});
