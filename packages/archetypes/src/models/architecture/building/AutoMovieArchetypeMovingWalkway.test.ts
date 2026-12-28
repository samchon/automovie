import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeMovingWalkway } from "./AutoMovieArchetypeMovingWalkway";

/** What rounding leaves of a placed part, metres. */
const PLACED: number = 1e-6;

describe("AutoMovieArchetypeMovingWalkway band", (): void => {
  test("lays its pallets level from comb to comb and back below, at any size", (): void => {
    for (const { width, length, plate, pallets } of [
      { width: 1.2, length: 8, plate: 0.05, pallets: { pitch: 0.4, turn: 0.25 } },
      { width: 1, length: 6, plate: 0.03, pallets: { pitch: 0.5, turn: 0.3 } },
    ]) {
      const { pitch } = pallets;
      const part = AutoMovieArchetypeMovingWalkway.part({
        width,
        length,
        plate,
        pallets,
        handrail: 1,
        mass: 7500,
        landing: 1,
        railOffset: 0.1,
        railDiameter: 0.08,
      });
      const fixture = openPartFixture({ walkway: part });
      try {
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id: "walkway" },
            { type: "affordances" },
          ),
        );
        const count: number = Math.max(4, Math.min(24, Math.round(length / pitch)));
        const palletsCount = affordances.filter(({ id }) => /^pallet\d+$/.test(id)).length;
        assert.equal(palletsCount, count);
        for (let k: number = 0; k < count; ++k) {
          const z: number = ((k + 0.5) / count) * length;
          const top = affordances.find(({ id }) => id === `pallet${k}`)!;
          assert.deepEqual([top.width, top.depth], [width, pitch]);
          const at = fixture.port("walkway", `pallet${k}`).at;
          assert.ok(Math.hypot(at[0], at[1], at[2] - z) < PLACED, `${k}`);
          const grip = fixture.port("walkway", `leftGrip${k}`).at;
          assert.ok(
            Math.hypot(grip[0] - width / 2 - 0.1, grip[1] - 1, grip[2] - z) < PLACED,
            `${k}`,
          );
        }
        for (const id of ["leftHandrail", "rightHandrail", "leftGrip1", "rightGrip1"])
          assert.ok(affordances.some((site) => site.id === id), id);
      } finally {
        fixture.close();
      }
      assertPartDetail(part, {
        ports: ["pallet1", "leftGrip1"],
        label: `walkway-${length}`,
      });
    }
  });

  test("places the skirts and panels from custom sides", (): void => {
    const skirt = {
      ...AutoMovieArchetypeMovingWalkway.SIDES.skirt,
      above: 0.2,
      gap: 0.01,
    };
    const part = AutoMovieArchetypeMovingWalkway.part({
      width: 1,
      length: 6,
      plate: 0.04,
      handrail: 1,
      mass: 7500,
      landing: 1,
      railOffset: 0.1,
      railDiameter: 0.08,
      sides: { skirt },
    });
    const fixture = openPartFixture({ walkway: part });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("walkway"));
      const leftPanel = appearance.parts.find(({ id }) => /leftPanel/.test(id));
      const leftSkirt = appearance.parts.find(({ id }) => /leftSkirt/.test(id));
      assert.ok(leftPanel !== undefined && leftSkirt !== undefined);
    } finally {
      fixture.close();
    }
  });
});
