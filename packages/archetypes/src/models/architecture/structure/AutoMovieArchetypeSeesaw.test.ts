import { AutoMovieCompiler } from "@automovie/compiler";
import { PLAYGROUND_INPUTS } from "../../../executable/cases/internal/PLAYGROUND_INPUTS";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeSeesaw } from "./AutoMovieArchetypeSeesaw";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

describe("AutoMovieArchetypeSeesaw", (): void => {
  for (const length of [2.8, 3.8]) {
    const inputs = { ...PLAYGROUND_INPUTS.seesaw, length };
    const seesaw = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeSeesaw.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeSeesaw.test.ts", line: 18, column: 7 },  ...inputs }),
    ));
    const reader = requireArchetypeFixture(compiler.model.prepare(seesaw, { tables: ["extent"], sites: [] }));
    assert.equal(seesaw.model.dimensions.length, length);
    const { masses, properties } = seesaw.model;
    assert.ok(Math.abs(properties!.mass - inputs.mass) <= 1e-9);
    assert.ok(Math.abs(masses.post! - inputs.mass + inputs.beamMass) <= 1e-9);
    test(`lays the beam's middle on its pivot (length ${length})`, (): void => {
      assert.ok(length !== undefined);
      const along = archetypeExtent(reader, "z", ["beam"]);
      assert.ok(Math.abs(along.size - length) <= 1e-12);
      assert.ok(Math.abs(along.low + along.high) <= 1e-12);
    });

    test(`seats a rider at each end, facing the pivot behind a handle (length ${length})`, (): void => {
      for (const [seat, handles, end] of [
        ["frontSeat", ["frontLeftHandle", "frontRightHandle"], 1],
        ["rearSeat", ["rearLeftHandle", "rearRightHandle"], -1],
      ] as const) {
        const at = seesaw.model.affordances.find(({ id }) => id === seat)!.frame.translation;
        assert.ok(end * at.z > 0, `${seat} on its end`);
        for (const handle of handles) {
          const grip = seesaw.model.affordances.find(({ id }) => id === handle)!.frame.translation;
          assert.ok(end * grip.z < end * at.z, `${handle} inboard of ${seat}`);
          assert.ok(grip.y > at.y, `${handle} above ${seat}`);
        }
      }
    });

    test(`keeps the shared model laws (length ${length})`, (): void => {
      assert.deepEqual(inspectArchetypeModel(compiler, seesaw), []);
    });
  }

  test("reports a beam on the ground, inside its post or with crossing handles", (): void => {
    const location = { file: "src/models/architecture/structure/AutoMovieArchetypeSeesaw.test.ts", line: 57, column: 5 };
    const { seesaw } = PLAYGROUND_INPUTS;
    for (const [declaration, reason] of [
      [AutoMovieArchetypeSeesaw.create({ location, ...seesaw, pivot: seesaw.beamDepth / 4 }), /rocks above the ground/],
      [AutoMovieArchetypeSeesaw.create({ location, ...seesaw, length: seesaw.postWidth / 2 }), /reaches beyond its post/],
      [AutoMovieArchetypeSeesaw.create({ location, ...seesaw, length: 2 * seesaw.seatDepth }), /own sides of the pivot/],
      [AutoMovieArchetypeSeesaw.create({ location, ...seesaw, handleInset: 0.01 }), /Seat enters .* into .*HandleBarPost/],
      [AutoMovieArchetypeSeesaw.create({ location, ...seesaw, gripOffset: 0.05 }), /own side of the post/],
      [AutoMovieArchetypeSeesaw.create({ location, ...seesaw, handleDiameter: 0.13 }), /over the edge of a face of/],
    ] as const) {
      const result = compiler.model.compile(declaration);
      const faults = requireDrawnFaults(result);
      assert.match(JSON.stringify(faults), reason);
    }
  });
});
