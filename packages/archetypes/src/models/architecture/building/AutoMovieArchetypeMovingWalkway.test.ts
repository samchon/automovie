import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeMovingWalkway } from "./AutoMovieArchetypeMovingWalkway";

/** What rounding leaves of a placed part, metres. */
const PLACED: number = 1e-6;

describe("AutoMovieArchetypeMovingWalkway band", (): void => {
  test("carries a pallet and both grips by metres while the landing and band stay fixed", () => {
    const part = AutoMovieArchetypeMovingWalkway.part({
      width: 1, length: 12, handrail: 1, railOffset: 0.1,
      pallets: { pitch: 0.4, turn: 0.25 },
    });
    const fixture = openPartFixture({ walkway: part });
    try {
      const halfLap = 12 + Math.PI * 0.25;
      const entry = fixture.port("walkway", "entryLanding");
      const band = fixture.port("walkway", "band");
      for (const run of [1, 1.1, 2 * halfLap + 1]) {
        const z = run % (2 * halfLap);
        for (const [place, x, y] of [
          ["pallet0", 0, 0],
          ["leftGrip0", 0.6, 1],
          ["rightGrip0", -0.6, 1],
        ] as const) {
          const { at, out } = fixture.port("walkway", place, { run });
          assert.ok(Math.hypot(at[0] - x, at[1] - y, at[2] - z) < PLACED, `${place}: ${at}`);
          assert.ok(Math.hypot(out[0], out[1] - 1, out[2]) < PLACED);
        }
        assert.deepEqual(fixture.port("walkway", "entryLanding", { run }), entry);
        assert.deepEqual(fixture.port("walkway", "band", { run }), band);
      }
      const below = fixture.port("walkway", "pallet0", { run: halfLap + 1 });
      assert.ok(Math.hypot(below.at[0], below.at[1] + 0.5, below.at[2] - 11) < PLACED);
      assert.ok(Math.hypot(below.out[0], below.out[1] + 1, below.out[2]) < PLACED);
    } finally {
      fixture.close();
    }
  });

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
        const halfLap = length + Math.PI * pallets.turn;
        const count = Math.ceil(2 * halfLap / pitch);
        const tops = affordances.filter(({ id }) => /^pallet\d+$/.test(id));
        assert.equal(tops.length, count);
        const reader = requireArchetypeFixture(fixture.compiler.parts.prepare("walkway", {
          ports: Array.from({ length: count }, (_, k) => [`pallet${k}`, `leftGrip${k}`]).flat(),
          controls: [],
        }));
        try {
          const { ports } = requireArchetypeFixture(reader.pose({}));
          for (const top of tops) {
            const k = Number(top.id.slice("pallet".length));
            assert.deepEqual([top.width, top.depth], [width, pitch]);
            const { xyz: at, xyzw: [x, y, z, w] } = ports[top.id]!;
            const grip = ports[`leftGrip${k}`]!.xyz;
            const up = 1 - 2 * (x * x + z * z);
            const ahead = 2 * (y * z + x * w);
            assert.ok(Math.hypot(grip[0] - width / 2 - 0.1, grip[1] - at[1] - up, grip[2] - at[2] - ahead) < PLACED, top.id);
            const s = k * 2 * halfLap / count;
            if (s >= pitch / 2 && s <= length - pitch / 2)
              assert.ok(Math.hypot(at[0], at[1], at[2] - s) < PLACED, top.id);
            if (s >= halfLap + pitch / 2 && s <= halfLap + length - pitch / 2)
              assert.ok(Math.hypot(at[0], at[1] + 2 * pallets.turn, at[2] - (length + halfLap - s)) < PLACED, top.id);
            // Both ends of a rigid pallet lie on the track, including at each comb.
            for (const offset of [-pitch / 2, pitch / 2]) {
              const h = at[1] - ahead * offset;
              const d = at[2] + up * offset;
              const outside = Math.max(0, -d, d - length);
              assert.ok(Math.abs(Math.hypot(outside, h + pallets.turn) - pallets.turn) < PLACED, top.id);
            }
          }
        } finally {
          reader.close();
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
