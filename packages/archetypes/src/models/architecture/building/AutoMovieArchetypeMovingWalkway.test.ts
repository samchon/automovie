import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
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
      const { pitch, turn } = pallets;
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeMovingWalkway.create({
            width, length, plate, pallets,
            handrail: 1, mass: 7500, landing: 1, railOffset: 0.1, railDiameter: 0.08,
          }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const extent = (part: string, along: { x: number; y: number; z: number }) =>
        requireArchetypeFixture(reader.read({ type: "extent", parts: [part], state: {}, along }));
      const { affordances } = publication.model;
      // The first pallet comes up at the entry comb, so its middle lies there.
      const lap: number = 2 * length + 2 * Math.PI * turn;
      const count: number = Math.ceil(lap / pitch);
      const apart: number = lap / count;
      for (let k: number = 1; k * apart + 0.5 * pitch < length; ++k) {
        const up = extent(`pallet-${k}`, { x: 0, y: 1, z: 0 });
        assert.ok(Math.abs(up.max) < PLACED && Math.abs(up.min + plate) < PLACED, `${k}`);
        const ahead = extent(`pallet-${k}`, { x: 0, y: 0, z: 1 });
        assert.ok(Math.abs(ahead.min - k * apart + 0.5 * pitch) < PLACED, `${k}`);
        const top = affordances.find(({ id }) => id === `pallet${k}`)!;
        assert.deepEqual([top.width, top.depth], [width, pitch]);
        const { x, y, z } = top.frame.translation;
        assert.ok(Math.hypot(x, y, z - k * apart) < PLACED, `${k}`);
        const grip = affordances.find(({ id }) => id === `leftGrip${k}`)!.frame.translation;
        assert.ok(
          Math.hypot(grip.x - width / 2 - 0.1, grip.y - 1, grip.z - k * apart) < PLACED,
          `${k}`,
        );
      }
      const numbers: number[] = affordances
        .filter(({ id }) => /^pallet\d+$/.test(id))
        .map(({ id }) => Number(id.slice(6)));
      assert.equal(numbers.length, count);
      const heights = numbers.map((k) => extent(`pallet-${k}`, { x: 0, y: 1, z: 0 }));
      // Both ends of a pallet lie on the band's way, so none sticks out where it turns.
      assert.ok(Math.max(...heights.map(({ max }) => max)) < PLACED);
      const lowest: number = Math.min(...heights.map(({ min }) => min));
      assert.ok(Math.abs(lowest + 2 * turn) < PLACED, `returns at ${lowest}`);
      // Each handrail stands on a panel over a deck, and the soffit closes the way back.
      const { skirt } = AutoMovieArchetypeMovingWalkway.SIDES;
      for (const part of ["leftPanel", "rightPanel"]) {
        const up = extent(part, { x: 0, y: 1, z: 0 });
        assert.ok(Math.abs(up.min - skirt.above) < PLACED && Math.abs(up.max - 1) < PLACED, part);
      }
      // A panel stands below each handrail, so no turn of the hand about it is open.
      for (const id of ["leftHandrail", "rightHandrail", "leftGrip1", "rightGrip1"])
        assert.equal(affordances.find((site) => site.id === id)!.holds, undefined, id);
      assert.ok(Math.abs(extent("soffit", { x: 0, y: 1, z: 0 }).max + 2 * turn) < PLACED);
      const beside = extent("leftSkirt", { x: 1, y: 0, z: 0 });
      assert.ok(Math.abs(beside.min - width / 2 - skirt.gap) < PLACED, "leaves the pallets free");
    }
  });

  test("places the skirts and panels from custom sides", (): void => {
    const skirt = {
      ...AutoMovieArchetypeMovingWalkway.SIDES.skirt,
      above: 0.2,
      gap: 0.01,
    };
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeMovingWalkway.create({
          width: 1,
          length: 6,
          plate: 0.04,
          handrail: 1,
          mass: 7500,
          landing: 1,
          railOffset: 0.1,
          railDiameter: 0.08,
          sides: { skirt },
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const extent = (part: string, along: { x: number; y: number; z: number }) =>
      requireArchetypeFixture(reader.read({ type: "extent", parts: [part], state: {}, along }));
    assert.ok(Math.abs(extent("leftPanel", { x: 0, y: 1, z: 0 }).min - skirt.above) < PLACED);
    assert.ok(Math.abs(extent("leftSkirt", { x: 1, y: 0, z: 0 }).min - (0.5 + skirt.gap)) < PLACED);
  });
});
