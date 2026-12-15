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
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISampleClipSequence } from "../keyframes/clip-playback/ISampleClipSequence";
import { prepareSampleClipSequence } from "../keyframes/clip-playback/prepareSampleClipSequence";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { prepareSampledPoint } from "./prepareSampledPoint";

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

// Every reader binding takes the motion's key list once.
function counted(keyframes: IAutoMovieKeyframe[]): {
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
        return keyframes;
      },
    },
    binds: (): number => binds,
  };
}

function context(
  positions: Record<string, IAutoMovieVector3>,
): IAutoMovieCorePerformShotGateContext {
  return {
    out: new AutoMovieCoreViolationCollector(),
    staged: {
      mounts: [],
      scene: { id: "set", name: null, nodes: [], cameras: [], lights: [] },
    },
    performance: {
      beat: "beat",
      plan: "Follow the walkers.",
      draft: [],
      revise: { review: "Keep the marks.", final: null },
      duration: 2,
    },
    base: "$input.draft",
    skeleton: (): null => null,
    hasActorContext: undefined,
    gaits: undefined,
    nodeIds: new Set(Object.keys(positions)),
    cameraIds: new Set(["camera"]),
    nodePositions: new Map(Object.entries(positions)),
    formationById: new Map(),
    formationPoints: new Map(),
    targetAt: undefined,
  };
}

function props(
  motions: Record<string, IAutoMovieMotion>,
  objectMotions: IAutoMovieClip[] = [],
): IAutoMovieCompilePerformShotCameras.IProps {
  return {
    liveCamera: "camera",
    frames: [],
    coverageJobs: [],
    scope: "$input",
    frameFormat: undefined,
    models: undefined,
    formationMotions: [],
    motions,
    objectMotions,
    rotations: new Map(
      Object.keys(motions).map(
        (node: string): [string, IAutoMovieQuaternion] => [node, { ...IDENTITY }],
      ),
    ),
    runtime: undefined,
  };
}

function point(actual: IAutoMovieVector3 | null, x: number, label: string): void {
  assert.ok(actual !== null, label);
  assert.ok(vclose(actual, { x, y: 0, z: -4 }, 1e-12), `${label}: ${JSON.stringify(actual)}`);
}

describe("prepareSampledPoint", () => {
  /**
   * A reader binds each node's fixed motion exactly once, on first demand,
   * however often and in whatever order it samples. The bound keys
   * stay its own: editing the motion's key list later changes only a fresh
   * reader. The object clip sequence is prepared once per reader.
   *
   * Walker: base (1, 0, -4), root x from 0 to 2 over 2 s, so x = 1 + t.
   * Strider: base (-1, 0, -4), root x from 0 to 4, so x = -1 + 2t. Their group
   * centroid is x = 3t / 2.
   */
  test("binds each fixed motion once across samples and keeps its keys", () => {
    const walkerKeys: IAutoMovieKeyframe[] = [key(0, 0), key(2, 2)];
    const walker = counted(walkerKeys);
    const strider = counted([key(0, 0), key(2, 4)]);
    let objects: number = 0;
    function prepareObjects(): ISampleClipSequence {
      ++objects;
      return prepareSampleClipSequence([]);
    }
    const marks: IAutoMovieCorePerformShotGateContext = context({
      walker: { x: 1, y: 0, z: -4 },
      strider: { x: -1, y: 0, z: -4 },
    });
    const given: IAutoMovieCompilePerformShotCameras.IProps = props({
      walker: walker.motion,
      strider: strider.motion,
    });
    const times: readonly number[] = [0.5, 2, 0, 1.5, 0.5, 1, 2, 0];

    const node: (t: number) => IAutoMovieVector3 | null = prepareSampledPoint(
      marks,
      given,
      { kind: "node", node: "walker" },
      prepareObjects,
    );
    for (const t of times) point(node(t), 1 + t, `walker at ${t}`);
    assert.equal(walker.binds(), 1, "walker binds once");
    assert.equal(objects, 1);

    const before: number = walker.binds();
    const group: (t: number) => IAutoMovieVector3 | null = prepareSampledPoint(
      marks,
      given,
      { kind: "group", nodes: ["walker", "strider"] },
      prepareObjects,
    );
    for (const t of [...times].reverse()) point(group(t), (3 * t) / 2, `group at ${t}`);
    assert.equal(walker.binds() - before, 1, "the group binds walker once");
    assert.equal(strider.binds(), 1, "the group binds strider once");
    assert.equal(objects, 2);

    // A later key list reaches only a fresh reader: 1 + 8 at the end.
    walkerKeys[1] = key(2, 8);
    point(node(2), 3, "bound walker keeps its keys");
    point(node(1), 2, "bound walker keeps its interior");
    point(
      prepareSampledPoint(marks, given, { kind: "node", node: "walker" }, prepareObjects)(2),
      9,
      "fresh walker reads the edited keys",
    );
  });

  /**
   * A group reads its members in order and stops at the first one without a
   * staged placement, so a later member's motion is never bound.
   */
  test("stops a group at its first unplaced member before binding later members", () => {
    const walker = counted([key(0, 0), key(2, 2)]);
    const read: (t: number) => IAutoMovieVector3 | null = prepareSampledPoint(
      context({ walker: { x: 1, y: 0, z: -4 } }),
      props({ walker: walker.motion }),
      { kind: "group", nodes: ["ghost", "walker"] },
      (): ISampleClipSequence => prepareSampleClipSequence([]),
    );
    for (const t of [0, 1, 2]) assert.equal(read(t), null);
    assert.equal(walker.binds(), 0);
  });

  /**
   * An object clip that animates the node answers before its motion, so a
   * motion that cannot be bound, here one without keys, is never bound.
   */
  test("reads a clip-driven node from the clip without binding its motion", () => {
    const walker = counted([]);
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
    const read: (t: number) => IAutoMovieVector3 | null = prepareSampledPoint(
      context({ walker: { x: 1, y: 0, z: -4 } }),
      props({ walker: walker.motion }, [clip]),
      { kind: "node", node: "walker" },
      (): ISampleClipSequence => prepareSampleClipSequence([clip]),
    );
    for (const t of [1, 0, 2, 0.5, 1]) point(read(t), 5 + t, `clip at ${t}`);
    assert.equal(walker.binds(), 0);
  });
});
