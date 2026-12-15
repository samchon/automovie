import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieClip,
  IAutoMovieCompilePerformShotCameras,
  IAutoMovieCorePerformShotGateContext,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import type { ICompilePerformShotFocusPullResult } from "./ICompilePerformShotFocusPullResult";
import { compilePerformShotFocusPull } from "./compilePerformShotFocusPull";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function root(x: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 },
    rotation: { ...IDENTITY },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function key(time: number, x: number): IAutoMovieKeyframe {
  return {
    time,
    pose: { skeleton: "walker", root: root(x), joints: [] },
    expression: null,
    easing: "linear",
    bezier: null,
  };
}

describe("compilePerformShotFocusPull", () => {
  /**
   * Both marks fall back to the walker's motion: base (1, 0, -4) plus a root
   * x from 0 to 2 over 2 s. The pull starts 0.5 s into a frame at 0 and lasts
   * 1 s, so the marks read x = 1.5 and x = 2.5.
   *
   * Each mark binds the motion at most once. Without a live resolver the
   * object clips are prepared once for both marks. A live resolver can change
   * borrowed clips between the marks, so each mark prepares them again:
   * exactly twice the clip reads.
   */
  test("binds the moving mark once per mark and shares clips without a live resolver", () => {
    let binds: number = 0;
    const motion: IAutoMovieMotion = {
      id: "walk",
      skeleton: "walker",
      duration: 2,
      loop: "none",
      get keyframes(): IAutoMovieKeyframe[] {
        ++binds;
        return [key(0, 0), key(2, 2)];
      },
    };
    let clipReads: number = 0;
    const tracks: IAutoMovieTrack[] = [
      {
        channel: { kind: "node", node: "prop", path: "translation" },
        interpolation: "linear",
        times: [0, 2],
        values: [0, 0, 0, 2, 0, 0],
      },
    ];
    const clip: IAutoMovieClip = {
      id: "prop",
      name: null,
      duration: 2,
      loop: "none",
      get tracks(): IAutoMovieTrack[] {
        ++clipReads;
        return tracks;
      },
    };
    const props: IAutoMovieCompilePerformShotCameras.IProps = {
      liveCamera: "camera",
      frames: [],
      coverageJobs: [],
      scope: "$input",
      frameFormat: undefined,
      models: undefined,
      formationMotions: [],
      motions: { walker: motion },
      objectMotions: [clip],
      rotations: new Map([["walker", { ...IDENTITY }]]),
      runtime: undefined,
    };
    function pull(
      targetAt: IAutoMovieCorePerformShotGateContext["targetAt"],
    ): [ICompilePerformShotFocusPullResult | null, AutoMovieCoreViolationCollector] {
      const out: AutoMovieCoreViolationCollector = new AutoMovieCoreViolationCollector();
      const context: IAutoMovieCorePerformShotGateContext = {
        out,
        staged: {
          mounts: [],
          scene: { id: "set", name: null, nodes: [], cameras: [], lights: [] },
        },
        performance: {
          beat: "beat",
          plan: "Pull focus along the walk.",
          draft: [],
          revise: { review: "Keep both marks.", final: null },
          duration: 2,
        },
        base: "$input.draft",
        skeleton: (): null => null,
        hasActorContext: undefined,
        gaits: undefined,
        nodeIds: new Set(["walker", "prop"]),
        cameraIds: new Set(["camera"]),
        nodePositions: new Map([
          ["walker", { x: 1, y: 0, z: -4 }],
          ["prop", { x: 0, y: 0, z: 0 }],
        ]),
        formationById: new Map(),
        formationPoints: new Map(),
        targetAt,
      };
      const result: ICompilePerformShotFocusPullResult | null =
        compilePerformShotFocusPull(
          context,
          props,
          {
            index: 0,
            action: {
              verb: "frame",
              actor: "camera",
              start: 0,
              duration: "auto",
              framing: "medium",
              move: "static",
              on: { kind: "node", node: "walker" },
              focus: { kind: "node", node: "walker" },
              focusPull: { start: 0.5, duration: 1, to: { kind: "node", node: "walker" } },
            },
          },
          2,
        );
      return [result, out];
    }

    let shared: number = 0;
    for (const live of [false, true, false]) {
      binds = 0;
      clipReads = 0;
      const [result, out] = pull(live ? (): null => null : undefined);
      assert.deepEqual(out.items, []);
      assert.ok(result !== null);
      assert.ok(vclose(result.focus, { x: 1.5, y: 0, z: -4 }, 1e-12), "first mark");
      assert.ok(vclose(result.focusPull.to, { x: 2.5, y: 0, z: -4 }, 1e-12), "second mark");
      assert.equal(result.focusPull.start, 0.5);
      assert.equal(result.focusPull.end, 1.5);
      assert.ok(binds >= 1 && binds <= 2, `${binds} motion binds for two marks`);
      assert.ok(clipReads > 0, "the marks prepare the object clips");
      if (live) assert.equal(clipReads, 2 * shared, "a live resolver prepares clips per mark");
      else if (shared === 0) shared = clipReads;
      else assert.equal(clipReads, shared, "a repeated pull prepares clips once");
    }
  });
});
