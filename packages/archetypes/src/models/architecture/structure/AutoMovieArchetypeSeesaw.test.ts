import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeSeesaw } from "./AutoMovieArchetypeSeesaw";

describe("AutoMovieArchetypeSeesaw.beam", (): void => {
  for (const seed of [1, 5]) {
    const seesaw = requireArchetypeFixture(AutoMovieArchetypeSeesaw.create({}, seed));
    const beam = AutoMovieArchetypeSeesaw.beam(seesaw);
    const { length } = seesaw.dimensions;

    test(`rocks the seesaw's own beam about its pivot at the origin (seed ${seed})`, (): void => {
      assert.ok(length !== undefined);
      const along = archetypeExtent(beam, "z", ["beam"]);
      assert.ok(Math.abs(along.size - length) <= 1e-12);
      assert.ok(Math.abs(along.low + along.high) <= 1e-12);
    });

    test(`seats a rider at each end, facing the pivot behind a handle (seed ${seed})`, (): void => {
      for (const [seat, handles, end] of [
        ["frontSeat", ["frontLeftHandle", "frontRightHandle"], 1],
        ["rearSeat", ["rearLeftHandle", "rearRightHandle"], -1],
      ] as const) {
        const at = beam.affordance(seat).frame.translation;
        assert.ok(end * at.z > 0, `${seat} on its end`);
        for (const handle of handles) {
          const grip = beam.affordance(handle).frame.translation;
          assert.ok(end * grip.z < end * at.z, `${handle} inboard of ${seat}`);
          assert.ok(grip.y > at.y, `${handle} above ${seat}`);
        }
      }
    });

    test(`keeps the shared model laws (seed ${seed})`, (): void => {
      assert.deepEqual(inspectArchetypeModel(beam), []);
    });
  }
});
