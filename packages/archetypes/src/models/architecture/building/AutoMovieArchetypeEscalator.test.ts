import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEscalator } from "./AutoMovieArchetypeEscalator";

const LOCATION = {
  file: "src/models/architecture/building/AutoMovieArchetypeEscalator.test.ts",
  line: 8,
  column: 1,
} as const;

/** What rounding leaves of a placed part, metres. */
const PLACED: number = 1e-6;

/** The pitch of the steps, metres. */
const PITCH: number = 0.4;

describe("AutoMovieArchetypeEscalator band", (): void => {
  test("climbs in level steps from comb to comb and comes back below, at any size", (): void => {
    for (const { incline, rise, width, plate, turn, transition } of [
      { incline: 30, rise: 4, width: 1, plate: 0.05, turn: 0.35, transition: { level: 2, upperRadius: 1, lowerRadius: 1 } },
      { incline: 40, rise: 3, width: 0.6, plate: 0.03, turn: 0.4, transition: { level: 3, upperRadius: 1.2, lowerRadius: 0.9 } },
    ]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeEscalator.create(
            {
              location: LOCATION, incline, rise, width, plate, transition, build: { turn },
              handrail: 1, mass: 7500, landing: 1, railOffset: 0.1, railDiameter: 0.08,
            },
            0,
          ),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const upright = (step: number) =>
        requireArchetypeFixture(
          reader.read({ type: "extent", parts: [`step-${step}`], state: {}, along: { x: 0, y: 1, z: 0 } }),
        );
      const { affordances } = publication.model;
      const steps = affordances.filter(({ id }) => /^step\d+$/.test(id));
      const slope: number = (incline * Math.PI) / 180;
      const { level, upperRadius, lowerRadius } = transition;
      const straight: number =
        (rise - (upperRadius + lowerRadius) * (1 - Math.cos(slope))) / Math.sin(slope);
      // The way of a step's middle from the lower comb to the upper one, and its lap.
      const curve: number = lowerRadius * slope;
      const start: number = level * PITCH - PITCH / 2;
      const climb: number = 2 * start + curve + straight + upperRadius * slope;
      const lap: number = 2 * climb + 2 * Math.PI * turn;
      assert.equal(steps.length, Math.ceil(lap / PITCH));
      // The steps share the lap evenly, by less than their pitch.
      const apart: number = lap / steps.length;

      const height = (step: number): number =>
        affordances.find(({ id }) => id === `step${step}`)!.frame.translation.y;
      const middle = affordances.find(({ id }) => id === "step0")!.frame.translation;
      assert.ok(Math.hypot(middle.x, middle.y, middle.z - PITCH / 2) < PLACED, "starts at the comb");
      steps.forEach(({ frame, surface }, k) => {
        assert.deepEqual(surface, steps[0]!.surface, `${k}`);
        const { x, y, z, w } = frame.rotation;
        assert.ok(Math.hypot(x, y, z) < PLACED && Math.abs(Math.abs(w) - 1) < PLACED, `${k} stays level`);
        assert.ok(Math.abs(upright(k).max - frame.translation.y) < PLACED, `${k} is its own top`);
        const way: number = k * apart;
        if (way < start) assert.ok(Math.abs(height(k)) < PLACED, `${k} at the lower floor`);
        if (way > climb - start && way < climb)
          assert.ok(Math.abs(height(k) - rise) < PLACED, `${k} at the upper floor`);
        if (way > start + curve + PITCH && way < start + curve + straight) {
          assert.ok(
            Math.abs(height(k) - height(k - 1) - apart * Math.sin(slope)) < PLACED,
            `${k} on the incline`,
          );
          const under: number = height(k - 1) - upright(k).min;
          assert.ok(under > -PLACED && under < PITCH - apart + PLACED, `${k} closes to the step below`);
        }
      });
      const grip = affordances.find(({ id }) => id === "leftGrip0")!.frame.translation;
      assert.ok(Math.hypot(grip.x - width / 2 - 0.1, grip.y - 1, grip.z - PITCH / 2) < PLACED);
    }
  });
});
