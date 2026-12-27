import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";

/**
 * Ricoh's GR III (ricoh-imaging.co.jp) 109.4 by 61.9 by 33.2 mm and 257 g, and
 * Fujifilm's X100VI (fujifilm-dsc.com) 128.0 by 74.8 by 55.3 mm and 521 g,
 * including lens, battery and card. The body strips are 26.5 and 33.2 mm deep.
 */
const MODELS = [
  ["grIII", 0.1094, 0.0619, 0.0265, 0.0332, 0.257],
  ["x100vi", 0.128, 0.0748, 0.0332, 0.0553, 0.521],
] satisfies [AutoMovieArchetypeCamera.Model, number, number, number, number, number][];

describe("AutoMovieArchetypeCamera", (): void => {
  test("builds each read body whole at its maker's size and weight, the lens standing before it", (): void => {
    for (const [model, width, height, thickness, depth, mass] of MODELS) {
      const camera = prepareStationery(AutoMovieArchetypeCamera.create({ model }));
      assert.ok(Math.abs(archetypeExtent(camera.reader, "x").size - width) <= 1e-12, `${model} width`);
      assert.ok(Math.abs(archetypeExtent(camera.reader, "y").size - height) <= 1e-12, `${model} height`);
      assert.ok(Math.abs(archetypeExtent(camera.reader, "z").size - depth) <= 1e-12, model);
      const body = archetypeExtent(camera.reader, "z", ["body"]);
      assert.ok(Math.abs(body.size - thickness) <= 1e-12, `${model} thickness without the lens`);
      assert.ok(archetypeExtent(camera.reader, "z", ["lens"]).low >= body.high - 1e-12, `${model} the lens before the body`);
      assert.ok(Math.abs(camera.model.properties!.mass - mass) <= 1e-12, `${model} mass`);
    }
  });

  test("holds the body by a power grip on the grip bar at -X, the shutter atop it, and braces the lower +X edge from below", (): void => {
    const camera = prepareStationery(AutoMovieArchetypeCamera.create({ model: "grIII" }));
    const bar = { x: archetypeExtent(camera.reader, "x", ["grip"]), y: archetypeExtent(camera.reader, "y", ["grip"]) };
    const body = archetypeExtent(camera.reader, "x", ["body"]);
    assert.ok(bar.x.high <= body.low + 1e-12, "the bar beside the body at -X");
    const grip = stationerySite(camera.model, "grip");
    assert.ok(Math.abs(grip.aperture! - bar.x.size) <= 1e-12 && Math.abs(grip.length! - bar.y.size) <= 1e-12, "round the whole bar");
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }).x + 1) <= 1e-12, "taken from -X");
    assert.ok(Math.abs(stationerySite(camera.model, "button").frame.translation.y - bar.y.high) <= 1e-12, "the shutter atop the bar");
    const support = stationerySite(camera.model, "support");
    assert.ok(Math.abs(support.frame.translation.x - body.high) <= 1e-12, "on the +X edge");
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(support.frame.rotation, { x: 0, y: 1, z: 0 }).y + 1) <= 1e-12, "from below");
    assert.ok(Math.abs(support.aperture! - 0.0619) <= 1e-12, "across the body's height");
  });
});
