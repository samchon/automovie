import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { bearingLoad } from "./bearingLoad";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

function refusal(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}

function tipped(body: IAutoMovieMotionHumanBody, roll: number, pitch: number = 0) {
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  return motionActionContext(body, {}, { posture: { ...standing, roll, pitch } });
}

test("scales the named segments' mass fraction by the share", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const whole: number = bearingLoad(context, { type: "segments", segments: ["hips", "spine"], share: 1 }, 0);
  assert.ok(0 < whole && whole < 1);
  // (m / M) s is linear in the share, bit for bit.
  assert.equal(bearingLoad(context, { type: "segments", segments: ["hips", "spine"], share: 0.25 }, 0), whole * 0.25);
  assert.equal(bearingLoad(context, { type: "segments", segments: ["hips", "spine"], share: 0 }, 0), 0);
  // Segment masses add.
  const hips: number = bearingLoad(context, { type: "segments", segments: ["hips"], share: 1 }, 0);
  const spine: number = bearingLoad(context, { type: "segments", segments: ["spine"], share: 1 }, 0);
  assert.ok(Math.abs(hips + spine - whole) < 1e-15);
});

test("refuses a share outside [0, 1] and segments without mass", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  assert.throws(() => bearingLoad(context, { type: "segments", segments: ["hips"], share: 1.5 }, 0), refusal("load.share"));
  assert.throws(() => bearingLoad(context, { type: "segments", segments: ["hips"], share: -0.1 }, 0), refusal("load.share"));
  assert.throws(() => bearingLoad(context, { type: "segments", segments: [], share: 0.5 }, 0), refusal("load.segments"));
});

test("grows the lean share as the trunk tips and mirrors it across sides", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const shares: number[] = [0, 10, 20, 30].map((roll: number): number => bearingLoad(tipped(body, roll), { type: "lean" }, 0));
  for (let i: number = 1; i < shares.length; ++i) assert.ok(shares[i - 1]! < shares[i]!, `roll ${i * 10}`);
  // A mirror-symmetric body tipped either way bears the same lean.
  const left: number = bearingLoad(tipped(body, -20), { type: "lean" }, 0);
  assert.ok(Math.abs(left - shares[2]!) < 1e-9);
});

test("refuses a lean whose trunk points below the hips", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  assert.throws(() => bearingLoad(tipped(body, 180), { type: "lean" }, 0), refusal("load"));
  assert.throws(() => bearingLoad(tipped(body, 0, 120), { type: "lean" }, 0), refusal("load"));
});
