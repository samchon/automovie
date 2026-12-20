import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeEasel } from "./AutoMovieArchetypeEasel";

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
});
