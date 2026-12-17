import { AutoMovieCoreFilmTolerance, AutoMovieCoreQuaternion, type AutoMovieCorePhysics } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionHumanBody } from "../../test/human/motionHumanBody";
import { armTrajectoryReading } from "../../test/motions/armTrajectoryReading";
import { prepareHumanArmOvershoot } from "./prepareHumanArmOvershoot";
import { prepareObstacleShape } from "./prepareObstacleShape";

type Room = ReturnType<ReturnType<typeof prepareHumanArmOvershoot>>;
type Obstacle = IAutoMovieMotionHumanColliders.IFramed;

test("the pressed forearm clears the entire axis through the wrist", (): void => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const radius: number = 1 / 128;
  const elbow: IAutoMovieVector3 = armTrajectoryReading.point(0);
  const wrist: IAutoMovieVector3 = armTrajectoryReading.point(1 / 4);
  const gap: number = body.measure.forearmRadius - AutoMovieCoreFilmTolerance.SELF + radius;
  // The sphere touches the constant-radius part of the forearm either
  // midway between two former probes or exactly at the terminal axis point.
  for (const x of [11 / 64, wrist.x]) {
    for (const depth of [1 / 1024, -1 / 1024]) {
      const read: Room = prepareHumanArmOvershoot(body, "right", [{
        pose: { rotation: AutoMovieCoreQuaternion.identity(), position: { x, y: gap - depth, z: 0 } },
        shapes: [armTrajectoryReading.sphere(radius)],
      }], false)([]);
      const metres: number = read(elbow, wrist) * Math.PI / 180 * body.measure.upperArm;
      // Round trip through joint degrees and metre-scale signed distances.
      assert.ok(Math.abs(metres - Math.max(0, depth)) < 32 * Number.EPSILON);
    }
  }
});

test("a posed forearm room keeps the elbow depth through nested reads and endpoint changes", (): void => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const radius: number = 1 / 32;
  const shape: IAutoMoviePhysicalShape = armTrajectoryReading.sphere(radius);
  const model: ReturnType<typeof prepareObstacleShape> = prepareObstacleShape(shape);
  const pose: Obstacle["pose"] = {
    rotation: AutoMovieCoreQuaternion.identity(), position: armTrajectoryReading.point(0),
  };
  let calls: number = 0;
  let nested: (() => void) | undefined;
  const observed: typeof model = {
    frame: model.frame,
    distance(at: Obstacle["pose"]): AutoMovieCorePhysics.SegmentDistance {
      const distance: AutoMovieCorePhysics.SegmentDistance = model.distance(at);
      return (a: IAutoMovieVector3, b: IAutoMovieVector3, taper?: readonly [number, number]): number => {
        ++calls;
        const run: (() => void) | undefined = nested;
        if (run !== undefined) {
          nested = undefined;
          run();
        }
        if (!Number.isFinite(a.x)) return 0;
        return distance(a, b, taper);
      };
    },
  };
  const place: ReturnType<typeof prepareHumanArmOvershoot> = prepareHumanArmOvershoot(
    body, "right", [], false, [], new Map([[shape, observed]]),
  );
  function room(): Room {
    return place([{ bone: "hips", shapes: [shape], pose }]);
  }
  const read: Room = room();
  const elbow: IAutoMovieVector3 = armTrajectoryReading.point(0);
  const wrist: IAutoMovieVector3 = armTrajectoryReading.point(1 / 4);
  // The elbow is the deepest point and needs the full forearm radius.
  const expected: number = ((body.measure.forearmRadius + radius) / body.measure.upperArm) * 180 / Math.PI;
  for (let i: number = 0; i < 4; ++i) assert.equal(read(elbow, wrist), expected);
  assert.ok(calls > 0);
  assert.equal(read({ ...elbow }, { ...wrist }), expected);
  elbow.x = -0;
  assert.equal(read(elbow, wrist), expected);
  elbow.x = 1 / 64;
  assert.equal(read(elbow, wrist), ((body.measure.forearmRadius + radius / 2) / body.measure.upperArm) * 180 / Math.PI);
  elbow.x = 0;
  assert.equal(read(elbow, wrist), expected);
  nested = (): void => {
    const entering: number = calls;
    assert.equal(read(elbow, wrist), expected);
    assert.ok(calls > entering);
  };
  assert.equal(read(armTrajectoryReading.point(1 / 128), wrist),
    ((body.measure.forearmRadius + radius * 3 / 4) / body.measure.upperArm) * 180 / Math.PI);
  assert.equal(nested, undefined);
  // A non-finite query stays on the direct path even when repeated.
  const unavailable: IAutoMovieVector3 = armTrajectoryReading.point(NaN);
  const raw: number = read(unavailable, wrist);
  const once: number = calls;
  assert.equal(read(unavailable, wrist), raw);
  assert.ok(calls > once);
  // Rebind the same obstacle after its pose changes. A fresh room must
  // not inherit a contact from the first placement.
  pose.position = armTrajectoryReading.point(2);
  assert.equal(room()(elbow, wrist), 0);
});

test("a forearm sweep agrees with fresh rooms on repeated and neighbouring wrist coordinates", (): void => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const obstacle: Obstacle = {
    pose: { rotation: AutoMovieCoreQuaternion.identity(), position: armTrajectoryReading.point(1 / 8) },
    shapes: [armTrajectoryReading.sphere(1 / 32)],
  };
  const bind: ReturnType<typeof prepareHumanArmOvershoot> =
    prepareHumanArmOvershoot(body, "right", [obstacle], false);
  const read: Room = bind([]);
  const elbow: IAutoMovieVector3 = armTrajectoryReading.point(0);
  const wrist: IAutoMovieVector3 = armTrajectoryReading.point(1 / 4);
  const direct: number = bind([])(elbow, wrist);
  assert.ok(direct > 0);
  for (let i: number = 0; i <= 64; ++i) {
    wrist.y = i / 128;
    assert.equal(read(elbow, wrist), bind([])(elbow, wrist));
  }
  assert.equal(read(elbow, wrist), 0);
  wrist.y = 0;
  assert.equal(read(elbow, wrist), direct);
  // Extending a collinear segment leaves its interior contact unchanged.
  // An obstacle beyond the wrist instead observes the very next coordinate.
  const beyond = prepareHumanArmOvershoot(body, "right", [{
    ...obstacle,
    pose: { ...obstacle.pose, position: armTrajectoryReading.point(1 / 4 + 1 / 64) },
  }], false);
  const terminal: Room = beyond([]);
  const before: number = terminal(elbow, wrist);
  wrist.x += Number.EPSILON;
  assert.equal(read(elbow, wrist), direct);
  const changed: number = beyond([])(elbow, wrist);
  assert.notEqual(changed, before);
  assert.equal(terminal(elbow, wrist), changed);
});
