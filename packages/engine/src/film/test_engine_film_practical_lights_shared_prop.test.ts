import { AutoMovieEngineShot } from "@automovie/engine";
import type {
  IAutoMovieClip,
  IAutoMovieModel,
  IAutoMoviePerformShotProps,
  IAutoMoviePerformedShot,
  IAutoMoviePointLight,
  IAutoMoviePracticalLightBinding,
  IAutoMovieTrack,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { IDENTITY_TRANSFORM } from "../../../../tooling/test-runner/src/support/engine/IDENTITY_TRANSFORM";
import { createModel } from "../../../../tooling/test-runner/src/support/engine/createModel";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Practical lights share the preparation of their moving prop in a shot.
 *
 * Scenarios:
 * 1. A second light on the same prop does not reread its clip duration. Both
 *    emitters follow the prop while retaining their own keys and offsets.
 * 2. An already prepared prop still requires explicit samples for a later light.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared preparation, separate emitters, and moving-prop refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Performs the same shot with one and two practical bindings, observes a real authored clip accessor, and checks the produced light tracks and binding-specific refusal.
 * @evidence contracts/development/testing.md#independent-expectations The staged prop stands at x = 10 before the motion starts at 1/4, then at x = 2. Each fixed emitter adds its own constant local offset to those positions.
 */
export function test_engine_film_practical_lights_shared_prop(): void {
  const first: IAutoMoviePracticalLightBinding = {
    id: "near-light",
    light: "near",
    prop: "torch",
    emitter: "tip",
    sampleTimes: [0.5],
  };
  const second: IAutoMoviePracticalLightBinding = {
    id: "far-light",
    light: "far",
    prop: "torch",
    emitter: "base",
    sampleTimes: [0.25, 0.75],
  };
  const near: IAutoMoviePointLight = {
    id: "near",
    type: "point",
    transform: IDENTITY_TRANSFORM,
    color: { r: 1, g: 1, b: 1, a: null, hex: null },
    intensity: 8,
    range: 12,
  };
  const torch: IAutoMovieModel = {
    ...createModel(null),
    affordances: [
      {
        id: "tip",
        kind: "socket",
        extent: null,
        frame: { ...IDENTITY_TRANSFORM, translation: { x: 0, y: 0.5, z: 0 } },
      },
      {
        id: "base",
        kind: "socket",
        extent: null,
        frame: { ...IDENTITY_TRANSFORM, translation: { x: 1, y: 0, z: 0 } },
      },
    ],
  };
  const props: IAutoMoviePerformShotProps = {
    script: {
      logline: "Two lamps follow a torch.",
      theme: "Practical lighting",
      cast: [],
      beats: [
        {
          id: "lighting",
          name: "Lighting",
          summary: "Move both emitters with the torch.",
          durationHint: 1,
        },
      ],
    },
    staged: {
      success: true,
      mounts: [],
      scene: {
        id: "studio",
        name: null,
        lights: [near, { ...near, id: "far" }],
        cameras: [
          {
            id: "camera",
            transform: IDENTITY_TRANSFORM,
            fovY: 45,
            near: 0.1,
            far: 100,
            depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 1 },
          },
        ],
        nodes: [
          {
            id: "torch",
            model: torch.id,
            transform: {
              ...IDENTITY_TRANSFORM,
              translation: { x: 10, y: 0, z: 0 },
            },
            motion: null,
            pose: null,
          },
        ],
      },
    },
    models: [torch],
    performance: {
      beat: "lighting",
      plan: "Keep the camera fixed.",
      draft: [],
      revise: { review: "The torch carries the lamps.", final: null },
      duration: 1,
    },
    synthesize: () => null,
    skeleton: () => null,
  };
  let reads: number = 0;
  const motion: IAutoMovieClip = {
    id: "torch-motion",
    name: null,
    get duration(): number {
      ++reads;
      return 1;
    },
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: "torch", path: "translation" },
        times: [0.25, 1],
        values: [2, 0, 0, 2, 0, 0],
        interpolation: "linear",
      },
    ],
  };
  function perform(
    bindings: readonly IAutoMoviePracticalLightBinding[],
  ): IAutoMoviePerformedShot {
    reads = 0;
    return AutoMovieEngineShot.performShot({
      ...props,
      practicalLights: bindings,
      objectMotions: [motion],
    });
  }

  const single: IAutoMoviePerformedShot = perform([first]);
  const singleReads: number = reads;
  const pair: IAutoMoviePerformedShot = perform([first, second]);
  if (!single.success || !pair.success)
    throw new Error(JSON.stringify([single, pair]));
  TestValidator.predicate(
    "the shot reads the authored motion",
    singleReads > 0,
  );
  TestValidator.equals(
    "same authored motion reads for one or two emitters",
    reads,
    singleReads,
  );
  const clips: IAutoMovieClip[] = pair.shot.lightMotions ?? [];
  TestValidator.equals(
    "light order",
    clips.map(({ id }) => id),
    [first.id, second.id],
  );
  const nearTrack: IAutoMovieTrack = clips[0]!.tracks[0]!;
  const farTrack: IAutoMovieTrack = clips[1]!.tracks[0]!;
  TestValidator.equals("near light's times", nearTrack.times, [0, 0.5, 1]);
  TestValidator.equals("far light's times", farTrack.times, [0, 0.25, 0.75, 1]);
  const nearPositions: number[] = [10, 0.5, 0, 2, 0.5, 0, 2, 0.5, 0];
  const farPositions: number[] = [11, 0, 0, 3, 0, 0, 3, 0, 0, 3, 0, 0];
  TestValidator.predicate(
    "each light follows its own emitter at its own times",
    nearTrack.values.length === nearPositions.length &&
      farTrack.values.length === farPositions.length &&
      nearTrack.values.every((value, i) => nclose(value, nearPositions[i]!, 1e-12)) &&
      farTrack.values.every((value, i) => nclose(value, farPositions[i]!, 1e-12)),
  );

  const missing: IAutoMoviePerformedShot = perform([
    first,
    { ...second, sampleTimes: undefined },
  ]);
  TestValidator.predicate(
    "later binding still requires explicit samples",
    !missing.success &&
      missing.violations.some(
        ({ path, expected }) =>
          path === "$input.practicalLights[1]" &&
          expected === "practical light sample times are required for a moving prop",
      ),
  );
}
