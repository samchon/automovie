import { nclose, throwsError } from "@automovie/config";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { createHumanNeutralPose } from "./createHumanNeutralPose";
import { createHumanNeutralTarget } from "./createHumanNeutralTarget";
import { resolveHumanFrameLandmarks } from "./resolveHumanFrameLandmarks";
import { resolveHumanPlacementDirection } from "./resolveHumanPlacementDirection";
import { resolveHumanPlacementFrame } from "./resolveHumanPlacementFrame";
import { resolveHumanPlacementFrames } from "./resolveHumanPlacementFrames";
import { resolveHumanPlacementPath } from "./resolveHumanPlacementPath";
import { resolveHumanPlacementPoint } from "./resolveHumanPlacementPoint";
import { resolveHumanPlacementPoints } from "./resolveHumanPlacementPoints";

function vclose(
  a: readonly number[],
  b: readonly number[],
  eps: number = 1e-6,
): boolean {
  return (
    a.length === b.length &&
    a.every((x: number, i: number): boolean => Math.abs(x - b[i]!) <= eps)
  );
}
import { resolveHumanPlacementRuns } from "./resolveHumanPlacementRuns";

const ROT_Z_90: AutoMovieMatrix3Tuple = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
];

const TABLE: IHumanPlacingTable = {
  chain: [
    {
      name: "pelvis",
      parent: null,
      offset: [0, 900, 0],
      rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
    },
    {
      name: "humerus",
      parent: "pelvis",
      offset: [0, 400, 150],
      rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
    },
    {
      name: "forearm",
      parent: "humerus",
      offset: [0, -280, 0],
      rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
    },
    {
      name: "bigtoe.proximal",
      parent: "pelvis",
      offset: [100, -850, 80],
      rotation: ROT_Z_90,
    },
  ],
  points: {
    shoulder: { frame: "humerus", local: [0, 0, 0] },
    elbow: { frame: "forearm", local: [0, 0, 0] },
    wrist: { frame: "forearm", local: [0, -240, 0] },
    "line.0": { frame: "pelvis", local: [10, 0, 0] },
    "line.1": { frame: "pelvis", local: [20, 5, 0] },
  },
  directions: {
    "arm.up": { frame: "humerus", local: [1, 0, 0] },
  },
  paths: {
    arm: ["shoulder", "elbow", "wrist"],
  },
};

describe("placement builders", () => {
  test("preserves rigid-body isometry under joint rotation and reuses reference frames when unposed", () => {
    const reference: IAutoMovieHumanF1Placement.IFrames =
      humanSegmentFrameWorld(TABLE.chain, (): undefined => undefined);
    assert.strictEqual(
      resolveHumanPlacementFrames(TABLE.chain, reference),
      reference,
    );
    const posed: IAutoMovieHumanF1Placement.IFrames =
      resolveHumanPlacementFrames(
        TABLE.chain,
        reference,
        (name: string): AutoMovieMatrix3Tuple | undefined =>
          name === "humerus" ? ROT_Z_90 : undefined,
      );
    // Rotating humerus +90 deg about +Z maps [0, -280, 0] -> [+280, 0, 0].
    const elbow: AutoMovieVector3Tuple = resolveHumanPlacementPoint(
      TABLE,
      "elbow",
      posed,
    );
    const wrist: AutoMovieVector3Tuple = resolveHumanPlacementPoint(
      TABLE,
      "wrist",
      posed,
    );
    assert.ok(vclose(elbow, [280, 1300, 150], 1e-12));
    assert.ok(vclose(wrist, [520, 1300, 150], 1e-12));
    // Rigid distance invariance between elbow and wrist.
    assert.ok(
      nclose(
        Math.hypot(
          wrist[0] - elbow[0],
          wrist[1] - elbow[1],
          wrist[2] - elbow[2],
        ),
        240,
        1e-12,
      ),
    );
    // Direction [1, 0, 0] rotated +90 deg about +Z becomes [0, 1, 0].
    assert.ok(
      vclose(resolveHumanPlacementDirection(TABLE, "arm.up", posed), [0, 1, 0], 1e-12),
    );
    assert.strictEqual(
      resolveHumanPlacementPoints(TABLE, "line", reference).length,
      2,
    );
    assert.strictEqual(resolveHumanPlacementPath(TABLE, "arm", posed).length, 3);
    // Origin-at-parent rule: shoulder->elbow lies on humerus, elbow->wrist lies on forearm.
    assert.deepStrictEqual(resolveHumanPlacementRuns(TABLE, "arm"), [
      "humerus",
      "forearm",
    ]);
  });

  test("transports all frame landmarks once from the supplied placement", () => {
    type Landmarks = ReturnType<typeof resolveHumanFrameLandmarks>;
    const names: readonly (keyof Landmarks)[] = [
      "epicondyleLateral",
      "epicondyleMedial",
      "styloidRadial",
      "styloidUlnar",
      "femoralEpicondyleLateral",
      "femoralEpicondyleMedial",
      "pternion",
      "suprasternale",
      "pronasale",
      "nasion",
      "subnasale",
      "stomion",
      "cheilion",
      "globe",
      "endocanthion",
      "exocanthion",
      "metacarpalBase",
      "tragion",
    ];
    const table: IHumanPlacingTable = {
      ...TABLE,
      points: Object.fromEntries(
        names.map((name: string, index: number): [string, IHumanPlacingTable["points"][string]] =>
          [name, { frame: "humerus", local: [index, -2, 3] }],
        ),
      ),
    };
    const frames: IAutoMovieHumanF1Placement.IFrames = humanSegmentFrameWorld(
      table.chain,
      (name: string): AutoMovieMatrix3Tuple | undefined =>
        name === "humerus" ? ROT_Z_90 : undefined,
    );
    let reads: number = 0;
    const landmarks: Landmarks = resolveHumanFrameLandmarks(
      table,
      frames,
      (name: string): AutoMovieVector3Tuple => {
        ++reads;
        return table.points[name]!.local;
      },
    );
    assert.equal(reads, 0);
    assert.equal(Object.keys(landmarks).length, names.length);
    for (const [index, name] of names.entries()) {
      const point: AutoMovieVector3Tuple = landmarks[name];
      // The quarter turn sends (i, -2, 3) to (2, i, 3) before adding the
      // shoulder origin. These integer operations are exact in binary64.
      assert.ok(vclose(point, [2, 1300 + index, 153], 0));
      assert.strictEqual(landmarks[name], point);
      assert.equal(reads, index + 1);
    }
    const incomplete: Landmarks = resolveHumanFrameLandmarks(TABLE, frames);
    assert.throws((): AutoMovieVector3Tuple => incomplete.tragion, /no point tragion/u);
  });

  test("only bound targets can request clearance or reference rotations", () => {
    let solves: number = 0;
    const target: (name: string) => AutoMovieMatrix3Tuple = createHumanNeutralTarget(
      TABLE.chain,
      ["humerus", "forearm"],
      new Map<string, () => AutoMovieMatrix3Tuple>([
        ["humerus", (): AutoMovieMatrix3Tuple => {
          ++solves;
          return ROT_Z_90;
        }],
        ["pelvis", (): AutoMovieMatrix3Tuple => {
          throw new Error("unexpected override");
        }],
      ]),
    );
    assert.strictEqual(target("forearm"), HUMAN_SEGMENT_FRAME_IDENTITY);
    assert.throws((): AutoMovieMatrix3Tuple => target("bigtoe.proximal"), /not a bound joint/u);
    assert.throws((): AutoMovieMatrix3Tuple => target("pelvis"), /not a bound joint/u);
    assert.equal(solves, 0);
    assert.strictEqual(target("humerus"), ROT_Z_90);
    assert.strictEqual(target("humerus"), ROT_Z_90);
    assert.equal(solves, 1);
  });

  test("Neutral-0 pose and neutral target policies partition articulated, bound, override, and floor-contact joints", () => {
    const neutralPose = createHumanNeutralPose({
      articulated: ["humerus", "forearm", "bigtoe.proximal"],
      bound: ["humerus", "bigtoe.proximal"],
    });
    assert.deepStrictEqual(neutralPose("forearm"), HUMAN_SEGMENT_FRAME_IDENTITY);
    assert.strictEqual(neutralPose("humerus"), undefined);
    assert.strictEqual(neutralPose("pelvis"), undefined);

    const target = createHumanNeutralTarget(
      TABLE.chain,
      ["humerus", "forearm", "bigtoe.proximal"],
      new Map<string, AutoMovieMatrix3Tuple>([["humerus", ROT_Z_90]]),
    );
    assert.deepStrictEqual(target("humerus"), ROT_Z_90);
    assert.deepStrictEqual(target("forearm"), HUMAN_SEGMENT_FRAME_IDENTITY);
    // Toe keeps its reference chain rotation (ROT_Z_90).
    assert.deepStrictEqual(target("bigtoe.proximal"), ROT_Z_90);
    assert.ok(throwsError(() => target("pelvis"), "not a bound joint"));
  });

  test("refuses unknown segments, points, polylines, directions, and paths", () => {
    const reference: IAutoMovieHumanF1Placement.IFrames =
      humanSegmentFrameWorld(TABLE.chain, (): undefined => undefined);
    assert.ok(
      throwsError(
        () => resolveHumanPlacementFrame("missing", reference),
        "no segment",
      ),
    );
    assert.ok(
      throwsError(
        () => resolveHumanPlacementPoint(TABLE, "missing", reference),
        "no point",
      ),
    );
    assert.ok(
      throwsError(
        () => resolveHumanPlacementPoints(TABLE, "missing", reference),
        "no polyline",
      ),
    );
    assert.ok(
      throwsError(
        () => resolveHumanPlacementDirection(TABLE, "missing", reference),
        "no direction",
      ),
    );
    assert.ok(
      throwsError(
        () => resolveHumanPlacementPath(TABLE, "missing", reference),
        "no path",
      ),
    );
  });
});
