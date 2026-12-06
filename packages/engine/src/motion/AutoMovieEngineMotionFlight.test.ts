import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineMotionFlight as Flight,
  AutoMovieEngineMotionTrajectoryPlanner as Trajectory,
} from "../index";

const gravity = 9.80665;

describe("AutoMovieEngineMotionFlight.along", () => {
  test("banks for one gravity and refuses a lower bank limit", () => {
    const plan = constantSpeedTrajectory([
      { kind: "turn", radius: gravity, angle: 90 },
    ]);
    const built = Flight.along({ plan });
    assert.ok(built.success);
    const state = built.value.state(Math.PI / 4);
    assert.ok(nclose(state.bank, 45, 1e-10));
    assert.ok(nclose(state.load, Math.SQRT2, 1e-10));

    const limited = Flight.along({ plan, bank: 44 });
    assert.ok(!limited.success);
    assert.equal(limited.type, "bank");
  });

  test("banks for the local acceleration inside a steering easement", () => {
    const plan = constantSpeedTrajectory([
      { kind: "straight", length: 12 },
      { kind: "clothoid", length: 4, curvature: 1 / gravity },
      { kind: "turn", radius: gravity, angle: 90 },
    ]);
    const built = Flight.along({ plan });
    assert.ok(built.success);
    // Halfway along the four-meter easement, curvature is half that of the turn.
    const state = built.value.state(14 / gravity);
    assert.ok(nclose(state.bank, (Math.atan(0.5) * 180) / Math.PI, 1e-9));
    assert.ok(nclose(state.load, Math.hypot(1, 0.5), 1e-9));
  });
});

describe("AutoMovieEngineMotionFlight.prepare", () => {
  test("reaches the runway within the touchdown sink bound", () => {
    const built = Flight.prepare({
      start: {
        position: { x: 0, y: 12, z: 0 },
        heading: 0,
        climb: -6,
        speed: 20,
        time: 2,
      },
      acceleration: 3,
      deceleration: 4,
      legs: [
        {
          type: "flare",
          ground: 2,
          height: 5,
          descent: 6,
          sink: 0.5,
          pitch: 8,
          touchdown: 20,
          speed: 0,
        },
      ],
    });
    assert.ok(built.success);
    const event = built.value.instants.find(
      (instant) => instant.label === "touchdown",
    );
    assert.ok(event);
    const before = built.value.at(event.time - 0.001);
    assert.ok(before.transform.position.y > 2);
    assert.ok(before.velocity.y >= -0.5 && before.velocity.y < 0);
    assert.ok(nclose(built.value.at(event.time).transform.position.y, 2, 1e-10));
  });

  test("checks peak loop load between the vertical endpoints", () => {
    const props: Flight.IProps = {
      start: {
        position: { x: 0, y: 20, z: 0 },
        heading: 0,
        climb: -90,
        speed: gravity,
        time: 0,
      },
      acceleration: 1,
      deceleration: 1,
      legs: [{ type: "loop", radius: gravity, angle: 180, speed: gravity }],
    };
    // Centripetal acceleration at the bottom adds one gravity to the load.
    const refused = Flight.prepare({ ...props, load: 1.5 });
    assert.ok(!refused.success);
    assert.equal(refused.type, "load");
    assert.ok(Flight.prepare({ ...props, load: 2.01 }).success);
  });
});

function constantSpeedTrajectory(
  legs: IAutoMovieMotionTrajectory.ITrajectory["legs"],
): IAutoMovieMotionTrajectory.IPlan {
  const built = Trajectory.plan({
    start: { x: 0, z: 0, heading: 0 },
    cruise: gravity,
    startSpeed: gravity,
    endSpeed: gravity,
    legs,
  });
  assert.ok(built.success);
  return built.plan;
}
