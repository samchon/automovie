import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanElbowPlace } from "./prepareHumanElbowPlace";
import { prepareHumanElbowPole } from "./prepareHumanElbowPole";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";

/*
 * An arm's elbow placed toward a pole: `motionHumanElbowPlace` puts the bend
 * where the upper arm and the forearm meet over the shoulder-to-goal line by
 * the law of cosines, on the side the pole points across that line, marked
 * `placed`; `motionHumanElbowPole` puts the pole out along the olecranon,
 * `POLE` of the forearm from the elbow, opposite to where flexing the elbow
 * `FLEX` degrees carries the hand.
 *
 * The body is built whole (`humanFixtureBody`) for the arm's measures and rig.
 *
 * Scenarios, the average man standing, his left wrist's goal 0.45 m ahead of
 * the shoulder and 0.2 m down, the pole straight up:
 *
 * 1. The bend lies an upper arm from the shoulder and a forearm from the goal,
 *    above the shoulder-to-goal line, and is marked placed.
 * 2. A goal past the arm's reach is placed at the line, the arm straight.
 * 3. The pole lies `POLE` of the elbow-to-wrist length from the elbow, against the
 *    hand's travel as the elbow flexes.
 */
test("places the elbow by the law of cosines on the pole's side, with the pole along the olecranon", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const frames = preparePoseBones(body, [
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
  ]);
  const resolve = prepareResolveHumanPosture(body);
  const bones = frames(resolve(standing).pose);
  const place = prepareHumanElbowPlace(body, "left");
  const shoulder: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
  const goal: IAutoMovieHumanLimbGoal = {
    point: AutoMovieEngineVector3.add(shoulder, { x: 0, y: -0.2, z: 0.45 }),
    bend: shoulder,
  };
  function up(): IAutoMovieVector3 {
    return { x: 0, y: 1, z: 0 };
  }

  // 1. The law of cosines.
  const placed: IAutoMovieHumanLimbGoal = place(standing, goal, up);
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(goal.point, shoulder),
  );
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    placed.bend,
    shoulder,
  );
  assert.ok(nclose(
      AutoMovieEngineVector3.length(out),
      body.measure.upperArm,
      ROUNDING,
    ) &&
      nclose(
        AutoMovieEngineVector3.distance(placed.bend, goal.point),
        body.measure.forearm,
        ROUNDING,
      ) &&
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          out,
          AutoMovieEngineVector3.scale(
            line,
            AutoMovieEngineVector3.dot(out, line),
          ),
        ),
        { x: 0, y: 1, z: 0 },
      ) > 0 &&
      placed.elbow === "placed", "the elbow between the bones, toward the pole");

  // 2. Out of reach.
  const far: IAutoMovieHumanLimbGoal = place(
    standing,
    {
      ...goal,
      point: AutoMovieEngineVector3.add(shoulder, { x: 0, y: 0, z: 2 }),
    },
    up,
  );
  assert.ok(nclose(
      AutoMovieEngineVector3.distance(
        far.bend,
        AutoMovieEngineVector3.add(shoulder, {
          x: 0,
          y: 0,
          z: body.measure.upperArm,
        }),
      ),
      0,
      1e-3,
    ), "past reach, the elbow on the line");

  // 3. The pole.
  const elbow: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition;
  const wrist: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
  const pole: IAutoMovieVector3 = prepareHumanElbowPole(body, "left")(
    standing,
    wrist,
    elbow,
  );
  const flexed: IAutoMovieVector3 = frames(resolve( {
      ...standing,
      joints: { leftLowerArm: [10, 0, 0] },
    }).pose,
  )[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
  assert.ok(nclose(
      AutoMovieEngineVector3.distance(pole, elbow),
      0.5 * AutoMovieEngineVector3.distance(wrist, elbow),
      ROUNDING,
    ) &&
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(pole, elbow),
        AutoMovieEngineVector3.subtract(flexed, wrist),
      ) < 0, "the pole out along the olecranon");
});

/** Rounding of the law of cosines and a normalization, metres. */
const ROUNDING: number = 1e-9;
