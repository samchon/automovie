import assert from "node:assert/strict";
import type { IAutoMovieSurfaceGraphic, IAutoMovieSurfaceGraphicLayerFeed, IAutoMovieSurfaceGraphicLayerText } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendSurfaceGraphicArtifact } from "./appendSurfaceGraphicArtifact";

describe("appendSurfaceGraphicArtifact", (): void => {
  /**
   * A single graphic admits its luminance, layer layout, fonts and camera feed.
   *
   * Scenarios:
   *
   * 1. A text layer without a font is allowed even with an empty registry.
   * 2. A negative luminance, negative corner, nonpositive size, and rectangle
   *    overflowing the right edge point to their own fields.
   * 3. A font may neither be blank nor absent from the registry. A feed's camera
   *    must exist and differ from the shot's own view.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Covers per-layer graphic bounds, emitter luminance, optional fonts, registered feeds and their reported order.
   * @evidence contracts/development/testing.md#behavioral-verification Calls appendSurfaceGraphicArtifact with typed text and feed layers and explicit font and camera sets. It reads exact ordered layer paths.
   * @evidence contracts/development/testing.md#independent-expectations The valid text uses the system font and a different staged camera. A negative corner, overflowing width, missing font or feed aimed at the shot's own view violates a distinct field. The authored row order fixes the expected diagnostics.
   */
  test("A single graphic admits its luminance, layer layout, fonts and camera feed", (): void => {
    const collector: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
    const text: IAutoMovieSurfaceGraphicLayerText = {
      kind: "text",
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      text: "Ready",
      size: 0.125,
      color: { r: 1, g: 1, b: 1, a: null, hex: null },
    };
    const feed: IAutoMovieSurfaceGraphicLayerFeed = {
      kind: "feed",
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      camera: "side",
      pixels: 64,
    };
    const graphic: IAutoMovieSurfaceGraphic = {
      emission: { kind: "emissive", luminance: 1 },
      background: null,
      layers: [text, feed],
    };
    const context: NonNullable<
      Parameters<typeof appendSurfaceGraphicArtifact>[3]
    > = {
      fonts: new Set<string>(),
      cameras: new Set(["front", "side"]),
      camera: "front",
    };
    appendSurfaceGraphicArtifact(graphic, "graphic", collector, context);
    assert.deepEqual(collector.items, [], "system text and a distinct staged feed are allowed");
    appendSurfaceGraphicArtifact(
      {
        ...graphic,
        emission: { kind: "emissive", luminance: -1 },
        layers: [
          { ...text, x: -0.125, height: 0, font: " " },
          { ...text, x: 0.5, font: "absent" },
          { ...feed, camera: "front" },
          { ...feed, camera: "missing", pixels: 0 },
        ],
      },
      "graphic",
      collector,
      context,
    );
    assert.deepEqual(collector.items.map(({ path }) => path), [
        "graphic.emission.luminance",
        "graphic.layers[0].x",
        "graphic.layers[0].height",
        "graphic.layers[0].font",
        "graphic.layers[1].width",
        "graphic.layers[1].font",
        "graphic.layers[2].camera",
        "graphic.layers[3].camera",
        "graphic.layers[3].pixels",
      ], "independent layer findings keep source order");
  });
});
