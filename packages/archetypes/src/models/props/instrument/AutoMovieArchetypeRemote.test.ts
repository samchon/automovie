import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";


describe("AutoMovieArchetypeRemote", (): void => {
  test("preserves Siri Remote measurements over 200 seeds", () => {
    for (let seed = 0; seed < 200; ++seed) {
      const { reader, model } = prepareStationery(AutoMovieArchetypeRemote.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeRemote.test.ts", line: 15, column: 51 }, }, seed));
      assert.ok(Math.abs(archetypeExtent(reader, "x").size - 0.035) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(reader, "y").size - 0.136) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(reader, "z").size - 0.00925) <= 1e-12);
      // The parts' shares of the whole are added up again.
      assert.ok(Math.abs(model.properties!.mass - 0.0696) <= 1e-12);
    }
  });

  test("builds the recorded Siri Remote without a seed and reports overriding its fixed width", () => {
    const fixed = prepareStationery(AutoMovieArchetypeRemote.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeRemote.test.ts", line: 24, column: 37 }, model: "siri" }));
    assert.ok(Math.abs(archetypeExtent(fixed.reader, "x").size - 0.035) <= 1e-12);
    for (const width of [0.035, 0.043]) {
      const invalid = compiler.model.compile(AutoMovieArchetypeRemote.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeRemote.test.ts", line: 26, column: 44 }, model: "siri", width }));
      assert.ok(requireDrawnFaults(invalid).some(({ segments }) => segments.includes("width")), `${width}`);
    }
  });
  test("presses the button out of the front and holds the case by its back and a pinch across its width", (): void => {
    for (const seed of [0, 1, 2]) {
      const remote = prepareStationery(AutoMovieArchetypeRemote.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeRemote.test.ts", line: 31, column: 40 }, }, seed));
      const x = archetypeExtent(remote.reader, "x");
      const z = archetypeExtent(remote.reader, "z");
      const button = stationerySite(remote.model, "button");
      assert.ok(Math.abs(button.frame.translation.z - z.high) <= 1e-12, `${seed} on the front face`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(button.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, `${seed} pressed into the front`);
      const grip = stationerySite(remote.model, "grip");
      assert.equal(grip.grip, "power");
      assert.ok(Math.abs((grip.aperture ?? 0) - z.size) <= 1e-12, `${seed} across the thickness`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, `${seed} on the back`);
      assert.ok(grip.frame.translation.y < button.frame.translation.y, `${seed} below the button`);
      const pinch = stationerySite(remote.model, "pinch");
      assert.ok(Math.abs((pinch.length ?? 0) - x.size) <= 1e-12 && Math.abs((pinch.aperture ?? 0) - z.size) <= 1e-12, `${seed} across the width`);
    }
  });
});
