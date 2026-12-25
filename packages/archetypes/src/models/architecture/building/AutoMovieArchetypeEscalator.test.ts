import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEscalator } from "./AutoMovieArchetypeEscalator";

/** What rounding leaves of a placed part, metres. */
const PLACED: number = 1e-6;

describe("AutoMovieArchetypeEscalator band", (): void => {
  test("climbs in level steps from comb to comb and comes back below, at any size", (): void => {
    for (const { incline, rise, width, plate, pitch = AutoMovieArchetypeEscalator.BUILD.pitch, turn, transition } of [
      { incline: 30, rise: 4, width: 1, plate: 0.05, turn: 0.35, transition: { level: 2, upperRadius: 1, lowerRadius: 1 } },
      { incline: 40, rise: 3, width: 0.6, plate: 0.03, pitch: 0.35, turn: 0.4, transition: { level: 3, upperRadius: 1.2, lowerRadius: 0.9 } },
    ]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeEscalator.create(
            {
              incline, rise, width, plate, transition, build: { pitch, turn },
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
      const start: number = level * pitch - pitch / 2;
      const climb: number = 2 * start + curve + straight + upperRadius * slope;
      const lap: number = 2 * climb + 2 * Math.PI * turn;
      assert.equal(steps.length, Math.ceil(lap / pitch));
      // The steps share the lap evenly, by less than their pitch.
      const apart: number = lap / steps.length;

      const height = (step: number): number =>
        affordances.find(({ id }) => id === `step${step}`)!.frame.translation.y;
      const middle = affordances.find(({ id }) => id === "step0")!.frame.translation;
      assert.ok(Math.hypot(middle.x, middle.y, middle.z - pitch / 2) < PLACED, "starts at the comb");
      steps.forEach(({ frame, surface }, k) => {
        assert.deepEqual(surface, steps[0]!.surface, `${k}`);
        const { x, y, z, w } = frame.rotation;
        assert.ok(Math.hypot(x, y, z) < PLACED && Math.abs(Math.abs(w) - 1) < PLACED, `${k} stays level`);
        assert.ok(Math.abs(upright(k).max - frame.translation.y) < PLACED, `${k} is its own top`);
        const way: number = k * apart;
        if (way < start) assert.ok(Math.abs(height(k)) < PLACED, `${k} at the lower floor`);
        if (way > climb - start && way < climb)
          assert.ok(Math.abs(height(k) - rise) < PLACED, `${k} at the upper floor`);
        if (way > start + curve + pitch && way < start + curve + straight) {
          assert.ok(
            Math.abs(height(k) - height(k - 1) - apart * Math.sin(slope)) < PLACED,
            `${k} on the incline`,
          );
          const under: number = height(k - 1) - upright(k).min;
          assert.ok(under > -PLACED && under < pitch - apart + PLACED, `${k} closes to the step below`);
        }
      });
      // Each handrail stands on a panel that ends in a round edge before the combs, and the
      // soffit lies under every step.
      const reach = (part: string, along: { x: number; y: number; z: number }) =>
        requireArchetypeFixture(reader.read({ type: "extent", parts: [part], state: {}, along }));
      const { skirt } = AutoMovieArchetypeEscalator.BUILD;
      const newel: number = (1 - skirt.above) / 2;
      for (const part of ["leftPanel", "rightPanel"]) {
        const up = reach(part, { x: 0, y: 1, z: 0 });
        assert.ok(Math.abs(up.min - skirt.above) < PLACED && Math.abs(up.max - rise - 1) < PLACED, part);
        // An arc is drawn within a millimetre.
        assert.ok(Math.abs(reach(part, { x: 0, y: 0, z: 1 }).min + newel) < 2e-3, part);
      }
      const rail = reach("leftLowerNewel", { x: 1, y: 0, z: 0 });
      assert.ok(Math.abs((rail.min + rail.max) / 2 - width / 2 - 0.1) < PLACED);
      assert.ok(
        Math.min(...steps.map((_, k) => upright(k).min)) > -2 * turn - pitch - PLACED &&
          Math.abs(reach("soffit", { x: 0, y: 1, z: 0 }).min + 2 * turn + pitch + skirt.thickness) < PLACED,
      );
      const grip = affordances.find(({ id }) => id === "leftGrip0")!.frame.translation;
      assert.ok(Math.hypot(grip.x - width / 2 - 0.1, grip.y - 1, grip.z - pitch / 2) < PLACED);
    }
  });
});
