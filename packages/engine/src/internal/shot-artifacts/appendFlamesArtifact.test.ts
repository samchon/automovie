import assert from "node:assert/strict";
import type { IAutoMovieFlameCue } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendFlamesArtifact } from "./appendFlamesArtifact";

describe("appendFlamesArtifact", (): void => {
  /**
   * A flame resolves its own emitter, physical size and emission contract.
   *
   * Scenarios:
   *
   * 1. A bound flame points to the emitter and interval of its staged binding.
   * 2. Duplicated identity, unknown node, missing emitter, inadmissible sizes and
   *    competing emission produce located findings in cue order.
   * 3. At the compiled boundary, the bound id must name a retained light clip.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Covers authored flame binding and cue faults, and the retained compiled light-clip requirement.
   * @evidence contracts/development/testing.md#behavioral-verification Calls appendFlamesArtifact with typed cue rows and a model/emitter context, then supplies a compiled context with an empty light set.
   * @evidence contracts/development/testing.md#independent-expectations The valid id names the same node, socket and interval. The deliberately repeated id, absent model or emitter, invalid size and competing emission each have their own authored path. A missing compiled clip can only fault the cue's light field.
   */
  test("A flame resolves its own emitter, physical size and emission contract", (): void => {
    const collector: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
    const cue: IAutoMovieFlameCue = {
      id: "wick",
      node: "lamp",
      emitter: "wick",
      seed: 7,
      size: { kind: "small", height: 0.125, radius: 0.03125 },
      on: { start: 0.5, end: 1 },
      light: "glow",
    };
    const nodes: Parameters<typeof appendFlamesArtifact>[1] = [
      { id: "lamp", model: "candle" },
    ];
    const context: NonNullable<Parameters<typeof appendFlamesArtifact>[4]> = {
      models: [
        {
          id: "candle",
          affordances: [
            {
              id: "wick",
              kind: "socket",
              extent: null,
              frame: {
                translation: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 1, y: 1, z: 1 },
              },
            },
          ],
        },
      ],
      bindings: [
        {
          id: "glow",
          light: "point",
          prop: "lamp",
          emitter: "wick",
          on: { start: 0.5, end: 1 },
        },
      ],
    };
    appendFlamesArtifact([cue], nodes, 1, collector, context);
    assert.deepEqual(collector.items, [], "known binding matches the flame");
    appendFlamesArtifact(
      [
        cue,
        {
          ...cue,
          node: "missing",
          light: "ghost",
          size: { kind: "small", height: 0, radius: 0.03125 },
          emission: {
            luminance: 1,
            color: { r: 1, g: 1, b: 1, a: null, hex: null },
          },
        },
        {
          ...cue,
          id: "wide",
          emitter: "missing",
          light: undefined,
          size: { kind: "open", diameter: 0.5, heatRelease: 1 },
        },
        {
          ...cue,
          id: "fast",
          light: undefined,
          size: { kind: "open", diameter: 0.03125, heatRelease: 1 },
          emission: {
            luminance: 1,
            color: { r: 1, g: 1, b: 1, a: null, hex: null },
          },
        },
      ],
      nodes,
      1,
      collector,
      context,
    );
    assert.deepEqual(collector.items.map(({ path }) => path), [
        "$input.flames[1].id",
        "$input.flames[1].node",
        "$input.flames[1].size.height",
        "$input.flames[1].light",
        "$input.flames[1].emission",
        "$input.flames[2].emitter",
        "$input.flames[2].size.heatRelease",
        "$input.flames[2].emission",
        "$input.flames[3].size.diameter",
      ], "author faults are located independently");
    const artifact: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
    appendFlamesArtifact([cue], nodes, 1, artifact, {
      lights: new Set<string>(),
    });
    assert.deepEqual(artifact.items.map(({ path }) => path), ["$input.flames[0].light"], "a missing bound clip is located at light");
  });
});
