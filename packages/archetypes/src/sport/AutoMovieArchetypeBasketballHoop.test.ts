import {
  AutoMovieEngineAffordanceValidation,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeBasketballHoop } from "./AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeGoal } from "./AutoMovieArchetypeGoal";
import { AutoMovieArchetypePuttingGreen } from "./AutoMovieArchetypePuttingGreen";
import { AutoMovieArchetypeSphericalBall } from "./AutoMovieArchetypeSphericalBall";

const origin = { x: 0, y: 0, z: 0 };
const up = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: 1 };
const identity: IAutoMovieRigidTransform = {
  position: origin,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  assert(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-9);
}

test("places the clear opening inside the rim metal for each producer and ring size", (): void => {
  const ball = AutoMovieArchetypeSphericalBall.create({
    kind: "basketball",
    diameter: 0.24,
  }).shapes().find((shape) => shape.kind === "sphere");
  assert(ball);
  const variants = [
    [AutoMovieArchetypeBasketballHoop.create({ ring: 0.45, bar: 0.016 }, 0), 0.225, 0.016],
    [AutoMovieArchetypeGoal.create({ kind: "basketballHoop", ring: 0.459, bar: 0.02 }, 7), 0.2295, 0.02],
  ] as const;
  for (const [hoop, insideRadius, tube] of variants) {
    const centre = { x: 0, y: 3.05 - tube / 2, z: 0.151 + insideRadius };
    const opening = hoop.affordance("rimOpening");
    assert.equal(opening.kind, "circular-aperture");
    assert.equal(opening.extent, null);
    assert.equal(opening.radius, insideRadius);
    close(opening.frame.translation, centre);
    close(hoop.site("rimOpening").translation, centre);
    close(AutoMovieEngineQuaternion.rotateVector(opening.frame.rotation, up), up);

    const ring = hoop.shapes().filter(({ id }) => id.startsWith("ring-"));
    assert.equal(ring.length, 16);
    const front = ring.find(({ id }) => id === "ring-1");
    assert(front);
    close(front.transform.position, { ...centre, z: centre.z + insideRadius + tube / 2 });
    const grip = hoop.affordance("rim");
    assert.equal(grip.kind, "bar");
    assert.equal(grip.grip, "hook");
    close(grip.frame.translation, front.transform.position);
    assert.equal(hoop.affordance("board").kind, "surface");

    const queries = ring.map((shape) =>
      AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape),
    );
    const clearance = (z: number, height: number): number => Math.min(
      ...queries.map(query => query(
        identity,
        { ...centre, y: centre.y + height, z },
        { ...centre, y: centre.y - height, z },
      ).distance),
    );
    assert(Math.abs(clearance(centre.z, 0) - insideRadius) < 1e-9);
    const limit = centre.z + insideRadius - ball.radius;
    assert(clearance(centre.z, 0.5) > ball.radius);
    assert(clearance(limit - 0.005, 0.5) > ball.radius);
    assert(clearance(limit + 0.005, 0.5) < ball.radius);

    const placed = hoop.placed("rimOpening", {
      translation: { x: 2, y: 4, z: -3 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    });
    close(placed.translation, { x: 2, y: 4 - centre.z, z: -3 + centre.y });
    close(AutoMovieEngineQuaternion.rotateVector(placed.rotation, up), forward);
  }
});

test("admits a positive circular opening and keeps other goal contacts in their declared shapes", (): void => {
  const opening = AutoMovieArchetypeBasketballHoop.create({ ring: 0.45 }).affordance("rimOpening");
  for (const [radius, expected] of [
    [0.225, []],
    [undefined, ["rimOpening.radius"]],
    [0, ["rimOpening.radius"]],
    [-1, ["rimOpening.radius"]],
  ] as const) {
    const violations = new AutoMovieEngineViolationCollector();
    AutoMovieEngineAffordanceValidation.validateAffordance(
      { ...opening, radius },
      "rimOpening",
      violations,
    );
    assert.deepEqual(violations.items.map((item) => item.path), expected);
  }
  const field = AutoMovieArchetypeGoal.create({ kind: "footballGoal" });
  assert.throws(() => field.affordance("rimOpening"));
  assert.equal(AutoMovieArchetypePuttingGreen.create().affordance("cup").kind, "socket");
});
