import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { publishedSize } from "../../../internal/authored-measures/publishedSize";
import { THROWERS_BANDS } from "../../../internal/handheld-accessories/THROWERS_BANDS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageSling } from "./AutoMovieArchetypeStageSling";

const { kind: _kind, mass: SLING_MASS, ...SLING_DIMS } = LONG_TOOL_INPUTS.sling;

describe("AutoMovieArchetypeStageSling", (): void => {
  test("builds each drawn sling at its stated weight", (): void => {
    const fixture = openPartFixture({
      sling: AutoMovieArchetypeStageSling.part({ ...SLING_DIMS, kg: SLING_MASS }),
    });
    try {
      assert.ok(
        Math.abs(fixture.weigh("sling").mass - SLING_MASS) <= 1e-12,
        "mass",
      );
    } finally {
      fixture.close();
    }
  });

  test("meets its two cords where each has run half of what the pouch leaves of the length", (): void => {
    const cases = [
      {
        length: publishedSize(THROWERS_BANDS.sling.length!),
        pouchLength: publishedSize(THROWERS_BANDS.sling.pouchLength!),
        own: {},
      },
      { length: 1.2, pouchLength: 0.3, own: { length: 1.2, pouchLength: 0.3 } },
    ];
    const fixture = openPartFixture(
      Object.fromEntries(
        cases.map(({ own }, i) => [
          `s${i}`,
          AutoMovieArchetypeStageSling.part({ ...SLING_DIMS, kg: SLING_MASS, ...own }),
        ]),
      ),
    );
    try {
      cases.forEach(({ length, pouchLength }, i) => {
        const ref = { type: "reference", target: "part-model", id: `s${i}` } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const loopParts = scene.parts
          .map(({ id }) => id)
          .filter((id) => id === "loop" || id.startsWith("loop:"));
        const loop = archetypeExtent(reader, "y", loopParts);
        const height: number = (loop.low + loop.high) / 2;
        assert.ok(
          Math.abs(2 * Math.hypot(pouchLength / 2, height) + pouchLength - length) <= 1e-9,
          `${length} laid out`,
        );
      });
    } finally {
      fixture.close();
    }
  });
});
