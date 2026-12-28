import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeInfant } from "./AutoMovieArchetypeInfant";

const specimen = { length: 0.46, head: 0.12, width: 0.14, depth: 0.12, kg: 4, headMass: 1 } as const;

describe("AutoMovieArchetypeInfant", (): void => {
  test("tops the swaddled bundle with the head, the whole infant as long as given", (): void => {
    const cases = [
      [0.42, 0.11],
      [0.5, 0.13],
    ] as const;
    const fixture = openPartFixture(
      Object.fromEntries(
        cases.map(([length, head], i) => [
          `i${i}`,
          AutoMovieArchetypeInfant.part({ ...specimen, length, head }),
        ]),
      ),
    );
    try {
      cases.forEach(([length, head], i) => {
        const ref = { type: "reference", target: "part-model", id: `i${i}` } as const;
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
        const y = archetypeExtent(reader, "y");
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12, `${length} long`);
        assert.ok(Math.abs(archetypeExtent(reader, "y", partsOf("head")).size - head) <= 1e-12, `${length} head`);
        assert.ok(Math.abs(archetypeExtent(reader, "y", partsOf("bundle")).high - (length - head)) <= 1e-12, `${length} the head sits on the bundle`);
        const headSite = affordances.find((a) => a.id === "head")!;
        assert.ok(Math.abs(headSite.frame.translation.y - (length - head / 2)) <= 1e-12, `${length} the head contact at its middle`);
      });
    } finally {
      fixture.close();
    }
  });

  test("cradles the seat under the bundle and supports the nape and back on its -Z side", (): void => {
    const fixture = openPartFixture({ infant: AutoMovieArchetypeInfant.part({ ...specimen }) });
    try {
      const ref = { type: "reference", target: "part-model", id: "infant" } as const;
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
      const site = (id: string) => {
        const found = affordances.find((a) => a.id === id);
        assert.ok(found, id);
        return found;
      };
      const z = archetypeExtent(reader, "z", partsOf("bundle"));
      const neck: number = archetypeExtent(reader, "y", partsOf("bundle")).high;
      const seat = site("seat");
      assert.equal(seat.frame.translation.y, 0);
      assert.ok(seat.surface?.type === "line");
      assert.ok(Math.abs(2 * seat.surface.radius - z.size) <= 1e-12, "across the bundle");
      for (const id of ["nape", "back"] as const)
        assert.ok(Math.abs(site(id).frame.translation.z - z.low) <= 1e-12, id);
      assert.ok(Math.abs(site("nape").frame.translation.y - neck) <= 1e-12, "the nape at the neck");
      const mouth = site("mouth").frame.translation;
      assert.equal(mouth.z, archetypeExtent(reader, "z", partsOf("head")).high);
      assert.ok(mouth.z > 0 && mouth.y > neck, "the mouth on the head's front");
    } finally {
      fixture.close();
    }
  });
});

test("a head cannot consume the entire length or mass", () => {
  refusePart(
    AutoMovieArchetypeInfant.part({ ...specimen, head: specimen.length }),
    /positive|length|head|must be/i,
  );
  refusePart(
    AutoMovieArchetypeInfant.part({ ...specimen, kg: 0 }),
    /positive|mass|kg|must be/i,
  );
});
