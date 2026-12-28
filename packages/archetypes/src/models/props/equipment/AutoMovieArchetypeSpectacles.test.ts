import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";

describe("AutoMovieArchetypeSpectacles", (): void => {
  test("applies authored templeHold and templeCut", (): void => {
    const fixture = openPartFixture({
      plain: AutoMovieArchetypeSpectacles.part({}),
      own: AutoMovieArchetypeSpectacles.part({
        templeHold: 0.04,
        templeCut: 0.0009,
      }),
    });
    try {
      const massOf = (id: string, partName: string): number => {
        const ref = { type: "reference", target: "part-model", id } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const masses = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "masses" }),
        );
        return scene.parts
          .map(({ id: pid }) => pid)
          .filter((pid) => pid === partName || pid.startsWith(`${partName}:`))
          .reduce((sum, pid) => sum + (masses[pid] ?? 0), 0);
      };
      const ownAffordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "own" },
          { type: "affordances" },
        ),
      );
      for (const id of ["leftTempleGrip", "rightTempleGrip"] as const) {
        const grip = ownAffordances.find((site) => site.id === id)!;
        assert.ok(Math.abs(grip.frame.translation.z + 0.04) < 1e-9, `${id}: ${grip.frame.translation.z}`);
      }
      assert.ok(massOf("own", "leftTemple") < massOf("plain", "leftTemple"));
    } finally {
      fixture.close();
    }
    refusePart(
      AutoMovieArchetypeSpectacles.part({ templeHold: 0.12 }),
      /length|positive|must be/i,
    );
  });
});
