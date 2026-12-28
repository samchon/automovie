import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { FIELD_IMPLEMENTS_SPONGE_RAMMER } from "../../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_SPONGE_RAMMER";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageSpongeRammer } from "./AutoMovieArchetypeStageSpongeRammer";

const { kind: _kind, mass: OWN_MASS, ...OWN_DIMS } = OWN_LONG_TOOL_INPUTS.spongeRammer;

describe("AutoMovieArchetypeStageSpongeRammer", (): void => {
  test("shares the sponge and rammer's weight among positive part masses", (): void => {
    const fixture = openPartFixture({ rammer: AutoMovieArchetypeStageSpongeRammer.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "rammer" } as const;
      const masses = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "masses" }),
      );
      const parts: [string, number][] = Object.entries(masses);
      assert.ok(parts.length > 0);
      for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
      const whole: number = parts.reduce((sum, [, mass]) => sum + mass, 0);
      assert.ok(Math.abs(whole - fixture.weigh("rammer").mass) <= 1e-12);
    } finally {
      fixture.close();
    }
  });

  test("stacks a necked rammer head, the staff and a woollen sponge of the stated sizes", (): void => {
    const cases = [
      {
        params: {},
        size: {
          length: FIELD_IMPLEMENTS_SPONGE_RAMMER.length,
          shaftDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.staff,
          rammerLength: FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer,
          rammerDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.rammerDiameter,
          neckDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.neckDiameter,
          spongeLength: FIELD_IMPLEMENTS_SPONGE_RAMMER.sponge,
          spongeDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.spongeDiameter,
          loops: FIELD_IMPLEMENTS_SPONGE_RAMMER.loops,
          woolMass: FIELD_IMPLEMENTS_SPONGE_RAMMER.wool,
        },
      },
      {
        params: { ...OWN_DIMS, kg: OWN_MASS },
        size: OWN_DIMS,
      },
    ];
    const fixture = openPartFixture(
      Object.fromEntries(
        cases.map(({ params }, i) => [`r${i}`, AutoMovieArchetypeStageSpongeRammer.part(params)]),
      ),
    );
    try {
      cases.forEach(({ size }, i) => {
        const ref = { type: "reference", target: "part-model", id: `r${i}` } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const masses = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "masses" }),
        );
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const massOf = (name: string): number =>
          partsOf(name).reduce((sum, pid) => sum + (masses[pid] ?? 0), 0);
        const same = (actual: number, expected: number, label: string): void =>
          assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
        same(archetypeExtent(reader, "y", [...partsOf("rammer"), ...partsOf("neck")]).size, size.rammerLength, "the rammer head");
        same(archetypeExtent(reader, "x", partsOf("rammer")).size, size.rammerDiameter, "its body");
        same(archetypeExtent(reader, "x", partsOf("neck")).size, size.neckDiameter, "its neck");
        same(archetypeExtent(reader, "x", partsOf("staff")).size, size.shaftDiameter, "the staff");
        same(archetypeExtent(reader, "y", partsOf("sponge")).size, size.spongeLength, "the sponge");
        same(archetypeExtent(reader, "x", partsOf("sponge")).size, size.spongeDiameter + 2 * size.loops, "its loops");
        same(massOf("sponge"), size.woolMass, "the wool");
        same(archetypeExtent(reader, "y").size, size.length, "the length");
        same(affordances.find((a) => a.id === "rammer")!.frame.translation.y, 0, "the rammer works at the foot");
        same(affordances.find((a) => a.id === "sponge")!.frame.translation.y, size.length, "the sponge at the top");
      });
    } finally {
      fixture.close();
    }
  });

  test("refuses heads that leave no staff", (): void => {
    refusePart(
      AutoMovieArchetypeStageSpongeRammer.part({ ...OWN_DIMS, kg: OWN_MASS, spongeLength: 1.5 }),
      /stations|height|positive|must/i,
    );
  });

  test("divides the rammer head and its neck by build.neck", (): void => {
    const fixture = openPartFixture({
      rammer: AutoMovieArchetypeStageSpongeRammer.part({
        ...OWN_DIMS,
        kg: OWN_MASS,
        build: { neck: 0.45 },
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "rammer" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const rammerLength = OWN_DIMS.rammerLength;
      assert.ok(Math.abs(archetypeExtent(reader, "y", partsOf("neck")).size - 0.45 * rammerLength) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(reader, "y", partsOf("rammer")).size - 0.55 * rammerLength) <= 1e-9);
    } finally {
      fixture.close();
    }
  });
});
