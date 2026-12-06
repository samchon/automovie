import type {
  IAutoMovieClip,
  IAutoMovieCompilePracticalLightMotion,
  IAutoMoviePracticalSurfaceTrack,
  IAutoMovieSpotLight,
  IAutoMovieSurfaceGraphic,
  IAutoMovieSurfaceGraphicTrack,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEnginePractical, AutoMovieEngineQuaternion } from "../index";

describe("AutoMovieEnginePractical", (): void => {
  test("A practical light follows a prop's separately started TRS channels", (): void => {
    const identity: IAutoMovieTransform = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const light: IAutoMovieSpotLight = {
      id: "lens/a~b",
      type: "spot",
      transform: identity,
      color: { r: 1, g: 1, b: 1, a: null, hex: null },
      intensity: 8,
      range: 12,
      coneAngle: 15,
    };
    const motion: IAutoMovieClip = {
      id: "prop",
      duration: 1,
      name: null,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: "torch", path: "translation" },
          times: [0.25, 1],
          values: [2, 0, 0, 2, 0, 0],
          interpolation: "linear",
        },
        {
          channel: { kind: "node", node: "torch", path: "rotation" },
          times: [0.75, 1],
          values: [
            0,
            0,
            Math.SQRT1_2,
            Math.SQRT1_2,
            0,
            0,
            Math.SQRT1_2,
            Math.SQRT1_2,
          ],
          interpolation: "linear",
        },
      ],
    };
    const input: IAutoMovieCompilePracticalLightMotion = {
      id: "practical",
      duration: 1,
      light,
      prop: {
        id: "torch",
        transform: {
          ...identity,
          translation: { x: 10, y: 0, z: 0 },
          scale: { x: 1, y: 2, z: 1 },
        },
      },
      emitter: { frame: { ...identity, translation: { x: 0, y: 0.5, z: 0 } } },
      objectMotions: [motion],
      sampleTimes: [0.75, 0.375, 0.75],
      on: { start: 0.25, end: 0.75 },
    };
    const clip: IAutoMovieClip = AutoMovieEnginePractical.compilePracticalLightMotion(
      input,
    );
    const [position, rotation, intensity]: IAutoMovieTrack[] = clip.tracks;
    assert.deepEqual(
      clip.tracks.map(({ channel }) =>
        channel.kind === "pointer" ? channel.pointer : "",
      ),
      [
        "/lights/lens~1a~0b/position",
        "/lights/lens~1a~0b/rotation",
        "/lights/lens~1a~0b/intensity",
      ],
      "escaped track ids",
    );
    const times: number[] = [0, 0.25, 0.375, 0.75, 1];
    assert.deepEqual(
      [position!.times, rotation!.times],
      [times, times],
      "merged canonical frame grid",
    );
    const frameRoundoff: number = 32 * Number.EPSILON;
    const expected: number[] = [10, 1, 0, 2, 1, 0, 2, 1, 0, 1, 0, 0, 1, 0, 0];
    assert.equal(
      position!.values.length === expected.length &&
        position!.values.every(
          (value: number, index: number) =>
            Math.abs(value - expected[index]!) <= frameRoundoff,
        ),
      true,
      "each emitter position follows its active channel frame",
    );
    for (const [index, own] of [
      { x: 0, y: 1, z: 0 },
      { x: -1, y: 0, z: 0 },
    ].entries()) {
      const i: number = index === 0 ? 0 : 12;
      const aim: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        {
          x: rotation!.values[i]!,
          y: rotation!.values[i + 1]!,
          z: rotation!.values[i + 2]!,
          w: rotation!.values[i + 3]!,
        },
        { x: 0, y: 0, z: -1 },
      );
      assert.equal(
        Math.hypot(aim.x - own.x, aim.y - own.y, aim.z - own.z) <= frameRoundoff,
        true,
        "the emitted light turns with its emitter",
      );
    }
    assert.deepEqual(
      [intensity!.interpolation, intensity!.times, intensity!.values],
      ["step", [0, 0.25, 0.75], [0, 8, 0]],
      "switch keys have an exclusive ending",
    );
    const flicker: IAutoMovieClip = AutoMovieEnginePractical.compilePracticalLightMotion(
      {
        ...input,
        flicker: {
          times,
          areas: [1, 1, 3, 4, 2],
          inside: [false, true, true, false, false],
          mean: 2,
        },
      },
    );
    assert.deepEqual(
      flicker.tracks[2]?.values,
      [0, 4, 12, 0, 0],
      "the flame sets on-state amplitude",
    );

    const still: IAutoMovieClip = AutoMovieEnginePractical.compilePracticalLightMotion(
      {
        ...input,
        light: {
          id: light.id,
          type: "point",
          transform: identity,
          color: light.color,
          intensity: 8,
          range: 12,
        },
        objectMotions: undefined,
        sampleTimes: undefined,
        on: undefined,
      },
    );
    assert.equal(
      still.tracks.length === 1 &&
        still.tracks[0]!.values.every(
          (value: number, i: number) => value === [10, 1, 0][i % 3],
        ),
      true,
      "a steady point does not override staged brightness or rotation",
    );

    assert.equal(
      throwsError(
        (): unknown =>
          AutoMovieEnginePractical.compilePracticalLightMotion({ ...input, on: { start: 0.75, end: 0.25 } }),
        "practical light interval",
      ) &&
        throwsError(
          (): unknown =>
            AutoMovieEnginePractical.compilePracticalLightMotion({ ...input, sampleTimes: [2] }),
          "sample times must lie",
        ) &&
        throwsError(
          (): unknown =>
            AutoMovieEnginePractical.compilePracticalLightMotion({ ...input, sampleTimes: [] }),
          "sample times are required",
        ),
      true,
      "bad sample and interval premises fail at compilation",
    );
  });

  test("A practical surface material key is held until its successor on one node and part", (): void => {
    const track: IAutoMoviePracticalSurfaceTrack = {
      node: "speaker",
      part: "lamp",
      keys: [
        { time: 0, material: "dark" },
        { time: 0.5, material: "lit" },
      ],
    };
    const shot: Parameters<typeof AutoMovieEnginePractical.samplePracticalSurfaceMaterial>[0] = {
      duration: 1,
      practicalSurfaces: [track],
    };
    assert.deepEqual(
      [0, 0.25, 0.5, 0.75, 0.25, 1].map((t: number) =>
        AutoMovieEnginePractical.samplePracticalSurfaceMaterial(
          shot,
          "speaker",
          "lamp",
          t,
        ),
      ),
      ["dark", "dark", "lit", "lit", "dark", undefined],
      "right-owned key boundaries support reverse seeks",
    );
    assert.deepEqual(
      [
        AutoMovieEnginePractical.samplePracticalSurfaceMaterial(
          shot,
          "spare",
          "lamp",
          0.5,
        ),
        AutoMovieEnginePractical.samplePracticalSurfaceMaterial(
          shot,
          "speaker",
          "case",
          0.5,
        ),
      ],
      [undefined, undefined],
      "track names both an instance and a part",
    );
  });

  test("an admitted surface track holds the last key at or before the read time", (): void => {
    const graphic: IAutoMovieSurfaceGraphic = {
      emission: { kind: "printed" },
      background: null,
      layers: [],
    };
    const track: IAutoMovieSurfaceGraphicTrack = {
      node: "panel",
      surface: "face",
      keys: [0, 0.25, 0.5, 0.75].map((time: number) => ({ time, graphic })),
    };
    assert.deepEqual(
      [0, 0.125, 0.25, 0.5, 0.75, 1, 0.375, 0].map((t: number) =>
        AutoMovieEnginePractical.sampleSurfaceGraphicKey(track, t),
      ),
      [0, 0, 1, 2, 3, 3, 1, 0],
      "upper bound is stable in either seek direction",
    );
    assert.equal(
      throwsError(
        (): number =>
          AutoMovieEnginePractical.sampleSurfaceGraphicKey(track, -0.125),
        'Surface graphic "panel/face" cannot be sampled',
      ),
      true,
      "before opening has no key",
    );
  });
});
