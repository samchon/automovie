import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieActionTarget,
  IAutoMovieClip,
  IAutoMovieCompilePerformShotCameras,
  IAutoMovieCorePerformShotGateContext,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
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

// Every binding of a mark reader takes the motion's key list once.
function counted(keyframes: () => IAutoMovieKeyframe[]): {
  motion: IAutoMovieMotion;
  binds: () => number;
} {
  let binds: number = 0;
  return {
    motion: {
      id: "walk",
      skeleton: "walker",
      duration: 2,
      loop: "none",
      get keyframes(): IAutoMovieKeyframe[] {
        ++binds;
        return keyframes();
      },
    },
    binds: (): number => binds,
  };
}

// The walker stands at (1, 0, -4) and its root moves x from 0 to 2 over 2 s.
function walking(): IAutoMovieKeyframe[] {
  return [key(0, 0), key(2, 2)];
}

function props(
  motion: IAutoMovieMotion,
  objectMotions: IAutoMovieClip[],
): IAutoMovieCompilePerformShotCameras.IProps {
  return {
    liveCamera: "camera",
    frames: [],
    coverageJobs: [],
    scope: "$input",
    frameFormat: undefined,
    models: undefined,
    formationMotions: [],
    motions: { walker: motion },
    objectMotions,
    rotations: new Map([["walker", { ...IDENTITY }]]),
    runtime: undefined,
  };
}

// A pull from 0.5 s to 1.5 s in a frame at 0, so the marks read t = 0.5, 1.5.
function pull(
  given: IAutoMovieCompilePerformShotCameras.IProps,
  targetAt: IAutoMovieCorePerformShotGateContext["targetAt"],
  to: IAutoMovieActionTarget = { kind: "node", node: "walker" },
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
      given,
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
          focusPull: { start: 0.5, duration: 1, to },
        },
      },
      2,
    );
  return [result, out];
}

function marks(
  result: ICompilePerformShotFocusPullResult | null,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): void {
  assert.ok(result !== null);
  assert.ok(vclose(result.focus, from, 1e-12), `first mark ${JSON.stringify(result.focus)}`);
  assert.ok(vclose(result.focusPull.to, to, 1e-12), `second mark ${JSON.stringify(result.focusPull.to)}`);
  assert.equal(result.focusPull.start, 0.5);
  assert.equal(result.focusPull.end, 1.5);
}

describe("compilePerformShotFocusPull", () => {
  /**
   * Without a live resolver the walker's motion and the object clips are fixed
   * for the whole pull, so both marks share one motion binding and one clip
   * preparation. A live resolver can change borrowed clips between the marks,
   * so each mark binds and prepares again: two bindings and exactly twice the
   * clip reads. Repeating either pull repeats the same counts.
   */
  test("binds a fixed moving mark once for both marks and again per mark under a live resolver", () => {
    const walker = counted(walking);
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
    const given: IAutoMovieCompilePerformShotCameras.IProps = props(walker.motion, [clip]);
    let fixedReads: number = 0;
    for (const live of [false, true, false, true]) {
      const before: number = walker.binds();
      clipReads = 0;
      const [result, out] = pull(given, live ? (): null => null : undefined);
      assert.deepEqual(out.items, []);
      marks(result, { x: 1.5, y: 0, z: -4 }, { x: 2.5, y: 0, z: -4 });
      assert.equal(walker.binds() - before, live ? 2 : 1, `${live ? "live" : "fixed"} motion binds`);
      assert.ok(clipReads > 0, "the marks prepare the object clips");
      if (!live && fixedReads === 0) fixedReads = clipReads;
      assert.equal(clipReads, live ? 2 * fixedReads : fixedReads, `${live ? "live" : "fixed"} clip reads`);
    }
  });

  /**
   * An object clip that animates the walker answers before its motion, so a
   * motion that cannot be bound, here one without keys, is never bound. The
   * clip moves the walker x from 5 to 7 over 2 s.
   */
  test("reads a clip-driven mark without binding its motion", () => {
    const invalid = counted((): IAutoMovieKeyframe[] => []);
    const clip: IAutoMovieClip = {
      id: "slide",
      name: null,
      duration: 2,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: "walker", path: "translation" },
          interpolation: "linear",
          times: [0, 2],
          values: [5, 0, -4, 7, 0, -4],
        },
      ],
    };
    for (const live of [false, true]) {
      const [result, out] = pull(props(invalid.motion, [clip]), live ? (): null => null : undefined);
      assert.deepEqual(out.items, []);
      marks(result, { x: 5.5, y: 0, z: -4 }, { x: 6.5, y: 0, z: -4 });
    }
    assert.equal(invalid.binds(), 0);
  });

  /**
   * A group whose first member has no staged placement refuses the second
   * mark at that member before any sampling, so only the first mark binds the
   * walker's motion.
   */
  test("refuses a group at its first missing member before binding the later members", () => {
    const walker = counted(walking);
    const [result, out] = pull(props(walker.motion, []), undefined, {
      kind: "group",
      nodes: ["ghost", "walker"],
    });
    assert.equal(result, null);
    assert.deepEqual(
      out.items.map(({ path }) => path),
      ["$input.draft[0].focusPull.to.nodes[0]"],
    );
    assert.equal(walker.binds(), 1);
  });
});
