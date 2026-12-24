import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeEasel } from "./AutoMovieArchetypeEasel";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

describe("AutoMovieArchetypeEasel", (): void => {
  test("rests the canvas of its stated size on the ledge and faces its whole front toward -Z", (): void => {
    const { reader, model: easel } = prepareStationery(AutoMovieArchetypeEasel.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeEasel.test.ts", line: 12, column: 56 }, ...TABLETOP_INPUTS.easel }));
    const { width, height } = easel.dimensions;
    assert.ok(width !== undefined && height !== undefined);
    const x = archetypeExtent(reader, "x", ["canvas"]);
    const y = archetypeExtent(reader, "y", ["canvas"]);
    const z = archetypeExtent(reader, "z", ["canvas"]);
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["ledge"]).high - y.low) <= 1e-12, "on the ledge");
    const face = stationerySite(easel, "canvas");
    assert.ok(Math.abs(face.frame.translation.z - z.low) <= 1e-12, "on the painted face");
    assert.ok(Math.abs(face.frame.translation.y - (y.low + y.high) / 2) <= 1e-12, "at the canvas' middle");
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, "out along -Z");
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 1, y: 0, z: 0 }).x - 1) <= 1e-12, "X along +X");
    assert.ok(Math.abs((face.width ?? 0) - x.size) <= 1e-12 && Math.abs(x.size - width) <= 1e-12, "its width across");
    assert.ok(Math.abs((face.depth ?? 0) - y.size) <= 1e-12 && Math.abs(y.size - height) <= 1e-12, "its height tall");
  });

  test("stands both legs on the floor, beside and above the canvas", (): void => {
    const { reader, model: easel } = prepareStationery(AutoMovieArchetypeEasel.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeEasel.test.ts", line: 29, column: 56 }, ...TABLETOP_INPUTS.easel, id: "easel" }));
    assert.equal(easel.id, "easel");
    const x = archetypeExtent(reader, "x", ["canvas"]);
    const y = archetypeExtent(reader, "y", ["canvas"]);
    for (const leg of ["leg-1", "leg1"]) {
      const height = archetypeExtent(reader, "y", [leg]);
      assert.ok(Math.abs(height.low) <= 1e-12 && height.high > y.high, `${leg} from the floor above the canvas`);
    }
    assert.ok(archetypeExtent(reader, "x", ["leg1"]).high > x.high && archetypeExtent(reader, "x", ["leg-1"]).low < x.low, "beside the canvas");
  });

  test("holds together and stands on three feet, whatever canvas it carries", (): void => {
    for (const sizes of [
      TABLETOP_INPUTS.easel,
      { width: 1.2, height: 1.5, centre: 1.1, mass: 9, canvasMass: 2.5, back: 0.8, bar: 0.045, depth: 0.035, rise: 0.05, ledge: 0.08 },
      { width: 0.18, height: 0.24, centre: 0.3, mass: 0.7, canvasMass: 0.1, back: 0.2, bar: 0.012, depth: 0.017, rise: 0.06, ledge: 0.03 },
    ]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeEasel.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeEasel.test.ts", line: 60, column: 11 }, ...sizes }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent", "gap", "distance"], sites: [] }),
      );
      const label: string = `canvas ${sizes.width} by ${sizes.height}`;
      for (const [part, other] of [
        ["canvas", "leg1"],
        ["canvas", "leg-1"],
        ["canvas", "ledge"],
        ["ledge", "leg1"],
        ["ledge", "leg-1"],
        ["crossbar", "leg1"],
        ["crossbar", "leg-1"],
      ] as const)
        // Two boxes square to the model touch where they overlap on each axis.
        for (const axis of ["x", "y", "z"] as const) {
          const one = archetypeExtent(reader, axis, [part]);
          const two = archetypeExtent(reader, axis, [other]);
          const apart = Math.max(one.low, two.low) - Math.min(one.high, two.high);
          assert.ok(apart <= 1e-9, `${label}: ${part} meets ${other}, ${apart} apart along ${axis}`);
        }
      const { metres } = requireArchetypeFixture(
        reader.read({ type: "gap", state: {}, from: ["crossbar"], to: ["legBack"] }),
      );
      assert.ok(metres <= 1e-9, `${label}: the third leg hangs ${metres} from the crossbar`);
      for (const leg of ["leg-1", "leg1", "legBack"])
        assert.ok(Math.abs(archetypeExtent(reader, "y", [leg]).low) <= 1e-9, `${label}: ${leg} on the floor`);
      const middle: number = requireArchetypeFixture(
        reader.read({ type: "distance", state: {}, from: { at: {} }, to: { centreOfMass: true }, along: "z" }),
      ).metres;
      assert.ok(
        middle > archetypeExtent(reader, "z", ["leg1"]).low &&
          middle < archetypeExtent(reader, "z", ["legBack"]).high,
        `${label}: the mass centre at ${middle} lies between the feet`,
      );
    }
  });

  test("folds the third leg against the other two", (): void => {
    const { reader, model } = prepareStationery(
      AutoMovieArchetypeEasel.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeEasel.test.ts", line: 99, column: 7 }, ...TABLETOP_INPUTS.easel }),
      true,
    );
    const { travel } = stationerySite(model, "fold");
    assert.ok(travel !== undefined && travel > 0 && travel < 90, `folds by ${travel}`);
    const { bar, depth } = model.dimensions;
    const folded = archetypeExtent(reader, "z", ["legBack"], { fold: [travel] });
    assert.ok(Math.abs(folded.high - (depth! / 2 + 2 * bar!)) <= 1e-6, "its foot against their backs");
  });

  test("reports a ledge below the floor, narrower than the canvas, and a third leg among the others", (): void => {
    for (const [change, reason] of [
      [{ centre: 0.3 }, "below what carries the model"],
      [{ back: 0.05 }, "behind the other two"],
      [{ ledge: 0.01 }, "whole thickness"],
      [{ bar: 0.5 }, "stand apart"],
      [{ canvasMass: 6 }, "part of the whole mass"],
    ] as const) {
      const faulty = compiler.model.compile(
        AutoMovieArchetypeEasel.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeEasel.test.ts", line: 120, column: 9 }, ...TABLETOP_INPUTS.easel, ...change }),
      );
      assert.ok(
        requireDrawnFaults(faulty).some((error) => error.reason.includes(reason)),
        reason,
      );
    }
  });
});
