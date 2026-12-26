import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";

describe("AutoMovieArchetypePhone", (): void => {
  // Apple's specifications 121029 and 121030, metres and kilograms.
  test.each([
    ["iphone16", 0.0716, 0.1476, 0.17],
    ["iphone16Plus", 0.0778, 0.1609, 0.199],
  ] as const)("has its maker's sizes: %s", (named, width, height, mass) => {
    const { reader, model } = prepareStationery(AutoMovieArchetypePhone.create({ model: named }));
    for (const [name, size, figure] of [
      ["width", archetypeExtent(reader, "x").size, width],
      ["height", archetypeExtent(reader, "y").size, height],
      ["thickness", archetypeExtent(reader, "z").size, 0.0078],
      ["mass", model.properties!.mass, mass],
    ] as const)
      assert.ok(Math.abs(size - figure) <= 1e-12, `${name}: ${size} is not ${figure}`);
  });

  test("lays out its glass, lens, grip and pinch on the case", (): void => {
    const phone = prepareStationery(AutoMovieArchetypePhone.create({ model: "iphone16" }));
    const x = archetypeExtent(phone.reader, "x");
    const y = archetypeExtent(phone.reader, "y");
    const z = archetypeExtent(phone.reader, "z");
    const middle = (y.low + y.high) / 2;
    const near = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
    /** Which way a site looks along the phone's thickness. */
    const facing = ({ frame }: ReturnType<typeof stationerySite>): number =>
      AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }).z;

    const screen = stationerySite(phone.model, "face");
    near(screen.frame.translation.x, (x.low + x.high) / 2, "glass across");
    near(screen.frame.translation.y, middle, "glass up");
    assert.ok(screen.width! < x.size && screen.depth! < y.size, "the glass lies inside the front's edges");

    const lens = stationerySite(phone.model, "lens");
    near(lens.frame.translation.z, z.low, "lens on the back");
    near(facing(lens), -1, "lens looks out of the back");
    assert.ok(lens.frame.translation.y > middle, "the lens sits high");

    const grip = stationerySite(phone.model, "grip");
    near(grip.aperture!, z.size, "grip across the thickness");
    near(facing(grip), -1, "grip on the back");
    assert.ok(grip.length! < y.size && grip.frame.translation.y - grip.length! / 2 >= y.low - 1e-12, "the grip lies on the case");
    assert.ok(grip.frame.translation.y < middle, "the grip holds the lower half");

    const pinch = stationerySite(phone.model, "pinch");
    near(pinch.length!, x.size, "pinch across the width");
    near(pinch.aperture!, z.size, "pinch over the thickness");
    assert.ok(y.low < pinch.frame.translation.y && pinch.frame.translation.y < grip.frame.translation.y, "the pinch is below the grip");
  });
});
