import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";

const near = (actual: number, expected: number, label: string): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);

describe("AutoMovieArchetypeRemote", (): void => {
  test("has the Siri Remote's sizes and is pressed on its front, held by its back and pinched across", (): void => {
    const { reader, model } = prepareStationery(AutoMovieArchetypeRemote.create({ model: "siri" }));
    const x = archetypeExtent(reader, "x");
    const z = archetypeExtent(reader, "z");
    // Apple's Apple TV 4K specifications, metres and kilograms.
    near(x.size, 0.035, "width");
    near(archetypeExtent(reader, "y").size, 0.136, "height");
    near(z.size, 0.00925, "thickness");
    near(model.properties!.mass, 0.0696, "mass");

    /** Which way a site looks along the remote's thickness. */
    const facing = ({ frame }: ReturnType<typeof stationerySite>): number =>
      AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }).z;
    const button = stationerySite(model, "button");
    near(button.frame.translation.z, z.high, "button on the front");
    near(facing(button), 1, "button pressed into the front");
    const grip = stationerySite(model, "grip");
    near(grip.aperture!, z.size, "grip across the thickness");
    near(facing(grip), -1, "grip on the back");
    assert.ok(grip.frame.translation.y < button.frame.translation.y, "the grip is below the button");
    const pinch = stationerySite(model, "pinch");
    near(pinch.length!, x.size, "pinch across the width");
    near(pinch.aperture!, z.size, "pinch over the thickness");
  });
});
