import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { HUMAN_GRIP_CANDIDATES_TURNS } from "./HUMAN_GRIP_CANDIDATES_TURNS";
import { humanGripCandidatesTilts } from "./humanGripCandidatesTilts";
import { prepareHumanGripCandidatesOf } from "./prepareHumanGripCandidatesOf";

/** Rounding of a rotated offset, metres or a unit axis. */
const EPSILON: number = 1e-9;

/** A 32 mm capsule bar along world z at an offset from the wrist point. */
function bar(
  wrist: IAutoMovieVector3,
  offset: IAutoMovieVector3,
): IAutoMovieMotionHumanGrasp.ITarget {
  const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(wrist, offset);
  return {
    point,
    approach: { x: 0, y: 1, z: 0 },
    axis: { x: 0, y: 0, z: 1 },
    grip: "power",
    width: 0.032,
    colliders: [
      {
        shape: {
          id: "bar",
          kind: "capsule",
          material: "steel",
          radius: 0.016,
          halfLength: 0.12,
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        frame: {
          position: point,
          rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
        },
      },
    ],
  };
}

/** A body whose pose resolution reads are counted, its readers left native. */
function counted(body: IAutoMovieMotionHumanBody): {
  body: IAutoMovieMotionHumanBody;
  reads: () => number;
} {
  let reads: number = 0;
  const resolution: IAutoMovieSkeletonPoseResolution.IRig = body.poseResolution;
  return {
    body: {
      ...body,
      get poseResolution(): IAutoMovieSkeletonPoseResolution.IRig {
        ++reads;
        return resolution;
      },
    },
    reads: () => reads,
  };
}

describe("prepareHumanGripCandidatesOf", () => {
  for (const name of ["m-average", "f-small"] as const)
    for (const side of ["left", "right"] as const satisfies readonly AutoMovieHumanSide[])
      test(`${name} ${side}: admits a bar under the palm and refuses one through the knuckles`, async () => {
        const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
        const sign: number = side === "left" ? 1 : -1;
        const wrist: IAutoMovieMotionHumanHand.IWrist = {
          point: { x: 0.7 * sign, y: 1.4, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        };
        const below = bar(wrist.point, { x: 0.05 * sign, y: -0.035, z: 0 });
        const count = counted(body);
        let axes: number = 0;
        const family = prepareHumanGripCandidatesOf(count.body, {
          target: {
            ...below,
            get axis(): IAutoMovieVector3 {
              ++axes;
              return below.axis;
            },
          },
          side,
          grip: "power",
          symmetry: "round",
        });
        assert.deepEqual(family.turns, HUMAN_GRIP_CANDIDATES_TURNS.round);
        assert.deepEqual(family.tilts, humanGripCandidatesTilts(body, side));
        // No declared length: no other end to keep apart.
        assert.deepEqual(family.other, []);

        assert.equal(family.accepts(wrist), true);
        assert.equal(axes, 0);
        const closed = family.closed(wrist);
        assert.ok(closed !== null);
        assert.equal(axes, 1);
        // At an identity wrist the rest-frame line is the bar's own offset and axis.
        assert.ok(vclose(closed.line.point, AutoMovieCoreVector3.subtract(below.point, wrist.point), EPSILON));
        assert.ok(vclose(closed.line.axis, below.axis, EPSILON));

        // The closure is prepared once: further candidates read no pose resolution
        // and repeat the same result exactly.
        const prepared: number = count.reads();
        for (let i: number = 0; i < 3; ++i) assert.deepEqual(family.closed(wrist), closed);
        assert.equal(count.reads(), prepared);

        const through = bar(wrist.point, { x: 0.11 * sign, y: 0, z: 0 });
        const buried: ReturnType<typeof prepareHumanGripCandidatesOf> =
          prepareHumanGripCandidatesOf(body, {
            target: through,
            side,
            grip: "power",
            symmetry: "round",
          });
        assert.equal(buried.accepts(wrist), false);
        assert.equal(buried.closed(wrist), null);
      });

  test("turns the bar's line into a rotated wrist's rest frame", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const wrist: IAutoMovieMotionHumanHand.IWrist = {
      point: { x: 0.7, y: 1.4, z: 0 },
      rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    };
    const target = bar(wrist.point, { x: 0, y: -0.035, z: -0.05 });
    const closed = prepareHumanGripCandidatesOf(body, {
      target,
      side: "left",
      grip: "power",
      symmetry: "round",
    }).closed(wrist);
    // The inverse quarter turn about y carries the world offset onto the
    // identity case's (0.05, -0.035, 0) and world z onto rest -x.
    assert.ok(closed !== null);
    assert.ok(vclose(closed.line.point, { x: 0.05, y: -0.035, z: 0 }, EPSILON));
    assert.ok(vclose(closed.line.axis, { x: -1, y: 0, z: 0 }, EPSILON));
  });

  test("keeps a straight bar's other end apart and leaves other grips untilted", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const target = bar({ x: 0.7, y: 1.4, z: 0 }, { x: 0.05, y: -0.035, z: 0 });
    const long = prepareHumanGripCandidatesOf(body, {
      target,
      side: "left",
      grip: "power",
      symmetry: "round",
      length: 0.4,
    });
    assert.deepEqual(long.other, long.tilts.map((tilt: number) => tilt + 180));
    const hook = prepareHumanGripCandidatesOf(body, {
      target: { ...target, grip: "hook" },
      side: "left",
      grip: "hook",
      symmetry: "round",
      length: 0.4,
    });
    assert.deepEqual(hook.tilts, [0]);
    assert.deepEqual(hook.other, [180]);
  });
});
