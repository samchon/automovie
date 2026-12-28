import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEscalator } from "./AutoMovieArchetypeEscalator";

/** What rounding leaves of a placed part, metres. */
const PLACED: number = 1e-6;

describe("AutoMovieArchetypeEscalator band", (): void => {
  test("climbs in level steps from comb to comb and comes back below, at any size", (): void => {
    for (const {
      incline,
      rise,
      width,
      plate,
      pitch = AutoMovieArchetypeEscalator.BUILD.pitch,
      turn,
      transition,
    } of [
      {
        incline: 30,
        rise: 4,
        width: 1,
        plate: 0.05,
        turn: 0.35,
        transition: { level: 2, upperRadius: 1, lowerRadius: 1 },
      },
      {
        incline: 40,
        rise: 3,
        width: 0.6,
        plate: 0.03,
        pitch: 0.35,
        turn: 0.4,
        transition: { level: 3, upperRadius: 1.2, lowerRadius: 0.9 },
      },
    ]) {
      const part = AutoMovieArchetypeEscalator.part({
        incline,
        rise,
        width,
        plate,
        transition,
        build: { pitch, turn },
        handrail: 1,
        mass: 7500,
        landing: 1,
        railOffset: 0.1,
        railDiameter: 0.08,
      });
      const fixture = openPartFixture({ escalator: part });
      try {
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id: "escalator" },
            { type: "affordances" },
          ),
        );
        const steps = affordances.filter(({ id }) => /^step\d+$/.test(id));
        const slope: number = (incline * Math.PI) / 180;
        const { level, upperRadius, lowerRadius } = transition;
        const flat: number = level * pitch;
        const straight: number =
          (rise - (upperRadius + lowerRadius) * (1 - Math.cos(slope))) / Math.sin(slope);
        const endZ: number =
          2 * flat +
          Math.sin(slope) * (lowerRadius + upperRadius) +
          Math.cos(slope) * straight;
        const expectedSteps: number = Math.max(
          6,
          Math.min(48, Math.round((2 * level * pitch + rise * 2) / pitch)),
        );
        assert.equal(steps.length, expectedSteps);

        for (let k = 0; k < steps.length; ++k) {
          const t: number = (k + 0.5) / steps.length;
          const at = fixture.port("escalator", `step${k}`).at;
          const out = fixture.port("escalator", `step${k}`).out;
          assert.ok(Math.hypot(out[0], out[1] - 1, out[2]) < PLACED, `${k} stays level`);
          assert.ok(Math.abs(at[0]) < PLACED, `${k} centered`);
          assert.ok(Math.abs(at[1] - t * rise) < PLACED, `${k} height`);
          assert.ok(Math.abs(at[2] - t * endZ) < PLACED, `${k} along`);
        }
        const grip = fixture.port("escalator", "leftGrip0").at;
        const first = fixture.port("escalator", "step0").at;
        assert.ok(
          Math.hypot(grip[0] - width / 2 - 0.1, grip[1] - (first[1] + 1), grip[2] - first[2]) <
            PLACED,
        );
      } finally {
        fixture.close();
      }
      assertPartDetail(part, {
        ports: ["step0", "leftGrip0"],
        label: `escalator-${incline}`,
      });
    }
  });
});
