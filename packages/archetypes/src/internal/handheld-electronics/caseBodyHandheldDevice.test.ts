import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";
import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";
import { caseBodyHandheldDevice } from "./caseBodyHandheldDevice";

describe("caseBodyHandheldDevice", (): void => {
  test("stands a width by height by depth case on Y zero, centred in X and Z", (): void => {
    for (const [width, height, depth] of [
      [0.07, 0.15, 0.008],
      [0.035, 0.142, 0.02],
    ] satisfies [number, number, number][]) {
      const builder: AutoMovieArchetypeBuilder<never, HandheldDeviceDimension> =
        new AutoMovieArchetypeBuilder<never, HandheldDeviceDimension>({
          material: "composite",
          name: "case",
          draw: new AutoMovieArchetypeDrawSession<HandheldDeviceDimension>("case", HANDHELD_DEVICE_UNITS, undefined),
        });
      caseBodyHandheldDevice(builder, width, height, depth);
      const model = builder.build(0.1);
      for (const [axis, low, high] of [
        ["x", -width / 2, width / 2],
        ["y", 0, height],
        ["z", -depth / 2, depth / 2],
      ] satisfies ["x" | "y" | "z", number, number][]) {
        const extent = archetypeExtent(model, axis, ["body"]);
        assert.ok(Math.abs(extent.low - low) <= 1e-12, `${axis} low ${extent.low}`);
        assert.ok(Math.abs(extent.high - high) <= 1e-12, `${axis} high ${extent.high}`);
      }
    }
  });
});
