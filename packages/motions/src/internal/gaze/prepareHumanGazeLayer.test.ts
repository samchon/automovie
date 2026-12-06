import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHumanGazeAim } from "./prepareHumanGazeAim";
import { prepareHumanGazeDirection } from "./prepareHumanGazeDirection";
import { prepareHumanGazeLayer } from "./prepareHumanGazeLayer";
import { prepareHumanGazeSaccade } from "./prepareHumanGazeSaccade";
import { prepareHumanGazeTurn } from "./prepareHumanGazeTurn";
import { prepareSplitHumanGaze } from "./prepareSplitHumanGaze";

/** Three speakers taken over in turn, the later two overlapping the first. */
const REQUESTS: readonly IAutoMovieMotionHumanGaze.ILayer[] = [
  { target: { kind: "person", subject: "one", region: "face" }, start: 0, end: 0.5, with: "head" },
  { target: { kind: "person", subject: "two", region: "face" }, start: 0.26, end: 0.7, with: "head" },
  { target: { kind: "person", subject: "three", region: "face" }, start: 0.28, end: 0.9, with: "head" },
];

/** Each speaker's face, rising 2 cm a second so the aim is read live. */
const FACES: Readonly<Record<string, IAutoMovieVector3>> = {
  one: { x: 1.5, y: 1.6, z: 1.5 },
  two: { x: -1, y: 1.6, z: 1 },
  three: { x: 0.8, y: 1.75, z: 1 },
};

const BONES: readonly AutoMovieHumanoidBone[] = ["head", "neck", "leftEye", "rightEye", "chest", "spine"];

/** Compare the gaze joints of two postures to rounding. */
function same(a: IAutoMovieMotionHumanPosture, b: IAutoMovieMotionHumanPosture): boolean {
  return BONES.every((bone): boolean =>
    ([0, 1, 2] as const).every((axis): boolean =>
      nclose(a.joints[bone]?.[axis] ?? 0, b.joints[bone]?.[axis] ?? 0, 1e-10),
    ),
  );
}

/** Minimum-jerk progress over a unit interval, held at its ends. */
function jerk(x: number): number {
  const u: number = Math.min(1, Math.max(0, x));
  return u ** 3 * (10 + u * (-15 + 6 * u));
}

async function fixture() {
  const body = await humanFixtureBody("m-average");
  const counts = { prepared: 0, read: 0 };
  const context: Pick<IAutoMovieMotionHumanLayer.IContext, "body" | "prepareAim"> = {
    body,
    prepareAim: (target) => {
      if (target.kind !== "person") throw new Error("Expected a face target");
      ++counts.prepared;
      const face: IAutoMovieVector3 = FACES[target.subject]!;
      return (seconds) => {
        ++counts.read;
        return { point: { ...face, y: face.y + 0.02 * seconds }, normal: { x: 0, y: 0, z: -1 } };
      };
    },
  };
  return { body, context, counts, posture: motionActionContext(body, {}).entry.posture };
}

test("keeps the incoming pose before the first request and after the last return", async () => {
  const { context, counts, posture } = await fixture();
  const track = prepareHumanGazeLayer(REQUESTS).apply(context);
  assert.equal(counts.prepared, REQUESTS.length);
  assert.equal(track(posture, -0.1), posture);
  assert.equal(track(posture, 1.6), posture);
  // Neither instant reads a target, and no sample prepares one.
  assert.equal(counts.read, 0);
  assert.equal(counts.prepared, REQUESTS.length);
});

test("gives a request zero weight on its own cue", async () => {
  const { context, posture } = await fixture();
  assert.ok(
    same(
      prepareHumanGazeLayer(REQUESTS).apply(context)(posture, 0.28),
      prepareHumanGazeLayer(REQUESTS.slice(0, 2)).apply(context)(posture, 0.28),
    ),
  );
});

test("composes overlapping requests in order, each faded by the later ones", async () => {
  const { body, context, counts, posture } = await fixture();
  const track = prepareHumanGazeLayer(REQUESTS).apply(context);
  const lastOnly = prepareHumanGazeLayer(REQUESTS.slice(2)).apply(context);

  // At 0.34 s all three requests are turning. Each part's weight is its own
  // minimum-jerk progress over its saccade or head-turn time, times one less
  // the progress of every later request.
  const t: number = 0.34;
  const direction = prepareHumanGazeDirection(body);
  const split = prepareSplitHumanGaze("head");
  const saccade = prepareHumanGazeSaccade();
  const turn = prepareHumanGazeTurn();
  const aim = prepareHumanGazeAim(body, "head");
  const stages = REQUESTS.map((request) => {
    const face: IAutoMovieVector3 = FACES[(request.target as { subject: string }).subject]!;
    const point: IAutoMovieVector3 = { ...face, y: face.y + 0.02 * t };
    const { yaw, pitch } = direction(posture, point);
    const { head } = split(yaw, pitch);
    return {
      point,
      eyes: jerk((t - request.start) / saccade(Math.min(Math.hypot(yaw, pitch), 30))),
      head: jerk((t - request.start) / turn(Math.hypot(head.yaw, head.pitch))),
    };
  });
  let expected: IAutoMovieMotionHumanPosture = posture;
  for (const [i, current] of stages.entries()) {
    const later = stages.slice(i + 1);
    expected = aim(expected, current.point, {
      eyes: later.reduce((w, stage) => w * (1 - stage.eyes), current.eyes),
      head: later.reduce((w, stage) => w * (1 - stage.head), current.head),
      trunk: 0,
    });
  }
  const reads: number = counts.read;
  assert.ok(same(track(posture, t), expected));
  // One live read for each of the three showing requests.
  assert.equal(counts.read - reads, REQUESTS.length);
  // Out-of-order samples replay the same requests.
  assert.ok(same(track(posture, 0.8), lastOnly(posture, 0.8)));
  assert.ok(same(track(posture, t), expected));
});
