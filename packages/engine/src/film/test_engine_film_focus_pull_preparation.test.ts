import { AutoMovieEngineShot } from "@automovie/engine";
import type {
  IAutoMovieActionTarget,
  IAutoMovieCameraIntent,
  IAutoMovieClip,
  IAutoMoviePerformShotProps,
  IAutoMoviePerformedShot,
  IAutoMovieSceneNode,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { IDENTITY_TRANSFORM } from "../../../../tooling/test-runner/src/support/engine/IDENTITY_TRANSFORM";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A focus pull samples its moving marks on the shot clock.
 *
 * Scenarios:
 * 1. One moving mark and two moving marks read the clip duration equally often.
 *    The marks still sample at different times, including the group centroid.
 * 2. A live resolver can override a mark or change the clip before a fallback.
 * 3. An absent group member still refuses the destination at its own path.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the preparation being shared and distinguish live resolution from fallback and refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Performs a staged shot with a native translation clip and records its duration reads, lens intent, and located violations.
 * @evidence contracts/development/testing.md#independent-expectations At 1/4 and 3/4 seconds x = 4t. The destination averages its marker with an anchor at x = 7, z = -8. If the live resolver sets the final key to x = 12, the marker reaches 9 m at the second mark.
 */
export function test_engine_film_focus_pull_preparation(): void {
  let durationReads: number = 0;
  const values: number[] = [0, 0, -4, 4, 0, -4];
  const clip: IAutoMovieClip = {
    id: "slide",
    name: null,
    get duration(): number {
      ++durationReads;
      return 1;
    },
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: "marker", path: "translation" },
        times: [0, 1],
        values,
        interpolation: "linear",
      },
    ],
  };
  const marker: IAutoMovieActionTarget = { kind: "node", node: "marker" };
  const group: IAutoMovieActionTarget = {
    kind: "group",
    nodes: ["marker", "anchor"],
  };
  const point: IAutoMovieActionTarget = {
    kind: "point",
    point: { x: 0, y: 0, z: -4 },
  };

  function perform(
    to: IAutoMovieActionTarget,
    targetAt?: IAutoMoviePerformShotProps["targetAt"],
  ): IAutoMoviePerformedShot {
    durationReads = 0;
    return AutoMovieEngineShot.performShot({
      script: {
        logline: "A camera follows two focus marks.",
        theme: "Focus",
        cast: [],
        beats: [
          {
            id: "focus",
            name: "Focus",
            summary: "Read both marks.",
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
          lights: [],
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
          nodes: ["marker", "anchor"].map((id): IAutoMovieSceneNode => ({
            id,
            model: id,
            transform: {
              ...IDENTITY_TRANSFORM,
              translation:
                id === "marker" ? { x: 0, y: 0, z: -4 } : { x: 7, y: 0, z: -8 },
            },
            motion: null,
            pose: null,
          })),
        },
      },
      performance: {
        beat: "focus",
        plan: "Pull focus across the slide.",
        draft: [
          {
            verb: "frame",
            actor: "camera",
            start: 0,
            duration: "auto",
            framing: "medium",
            move: "static",
            on: point,
            focus: marker,
            focusPull: { start: 0.25, duration: 0.5, to },
          },
        ],
        revise: { review: "Keep both marks on the shot clock.", final: null },
        duration: 1,
      },
      synthesize: () => null,
      skeleton: () => null,
      objectMotions: [clip],
      targetAt,
    });
  }

  function intent(result: IAutoMoviePerformedShot): IAutoMovieCameraIntent {
    if (!result.success) throw new Error(JSON.stringify(result.violations));
    return result.shot.cameraIntent![0]!;
  }

  const single: IAutoMovieCameraIntent = intent(perform(point));
  const singleReads: number = durationReads;
  const pair: IAutoMovieCameraIntent = intent(perform(group));
  TestValidator.predicate("reads the authored clip", singleReads > 0);
  TestValidator.equals(
    "same clip reads for one or two moving marks",
    durationReads,
    singleReads,
  );
  TestValidator.predicate(
    "literal destination",
    vclose(single.focusPull!.to, point.point, 1e-12),
  );
  TestValidator.equals(
    "shot-local mark times",
    [pair.focusPull!.start, pair.focusPull!.end],
    [0.25, 0.75],
  );
  TestValidator.predicate(
    "marker at start",
    vclose(pair.focus!, { x: 1, y: 0, z: -4 }, 1e-12),
  );
  TestValidator.predicate(
    "group at end",
    vclose(pair.focusPull!.to, { x: 5, y: 0, z: -6 }, 1e-12),
  );

  const override: IAutoMovieCameraIntent = intent(
    perform(group, (target) =>
      target.kind === "group" ? { x: -3, y: 2, z: -7 } : null,
    ),
  );
  TestValidator.predicate(
    "live mark wins",
    vclose(override.focusPull!.to, { x: -3, y: 2, z: -7 }, 1e-12),
  );
  const changed: IAutoMovieCameraIntent = intent(
    perform(group, (target) => {
      if (target.kind === "group") values[3] = 12;
      return null;
    }),
  );
  TestValidator.predicate(
    "first mark kept",
    vclose(changed.focus!, { x: 1, y: 0, z: -4 }, 1e-12),
  );
  TestValidator.predicate(
    "fresh fallback after the live callback",
    vclose(changed.focusPull!.to, { x: 8, y: 0, z: -6 }, 1e-12),
  );

  const missing: IAutoMoviePerformedShot = perform({
    kind: "group",
    nodes: ["marker", "missing"],
  });
  TestValidator.predicate(
    "missing group member refuses the destination",
    !missing.success &&
      missing.violations.some(
        ({ path }) => path === "$input.draft[0].focusPull.to.nodes[1]",
      ),
  );
}
