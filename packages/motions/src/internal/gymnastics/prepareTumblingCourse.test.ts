import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareTumblingCourse } from "./prepareTumblingCourse";

const at = (x: number, z: number): IAutoMovieMotionFrameTarget => ({
  type: "world",
  transform: {
    position: { x, y: 0, z },
    rotation: AutoMovieCoreQuaternion.identity(),
  },
});
const neutral: IAutoMovieMotionHumanGymnastics.IBeat = {
  seconds: 0.25,
  posture: { pitch: 0, yaw: 0, roll: 0, lift: 0, joints: {} },
};

/** A cartwheel whose kind getter counts every read. */
function cartwheel(reach: number): {
  params: IAutoMovieMotionHumanGymnastics.Tumble;
  reads: () => number;
} {
  let reads: number = 0;
  const params: IAutoMovieMotionHumanGymnastics.Tumble = {
    get kind(): "cartwheel" {
      ++reads;
      return "cartwheel";
    },
    lead: "right",
    hands: { left: at(0.2, reach), right: at(-0.2, reach) },
    feet: { left: at(0.2, 2), right: at(-0.2, 2) },
    kick: neutral,
    handsDown: neutral,
    inverted: { ...neutral, posture: { ...neutral.posture, pitch: 180 } },
    firstHandUp: neutral,
    firstFootDown: neutral,
    feetDown: neutral,
    relax: neutral,
  };
  return { params, reads: (): number => reads };
}

test("publishes family and decisive from one pair of kind reads, whatever order the engine asks", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const supported = cartwheel(1);
  const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
    prepareTumblingCourse(motionActionContext(body, supported.params)),
  );
  const refused = cartwheel(40);
  readMotionFinding(prepareTumblingCourse(motionActionContext(body, refused.params)));

  assert.equal(plan.decisive, "inverted");
  assert.equal(
    supported.reads() - refused.reads(),
    2,
    "publication captures family and decisive once, each from its own read",
  );
  const settled: number = supported.reads();
  assert.equal(plan.decisive, "inverted");
  assert.equal(supported.reads(), settled, "a published pair is read no more");
});

test("reads no kind for publication when the support is refused", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const refused = cartwheel(40);
  const finding: IAutoMovieMotionError = readMotionFinding(
    prepareTumblingCourse(motionActionContext(body, refused.params)),
  );
  const staged: number = refused.reads();
  assert.notEqual(finding.axis, "inverted.posture");
  assert.equal(refused.reads(), staged, "a refused support publishes nothing later");
});
