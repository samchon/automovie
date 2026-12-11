import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { towedRideArchetype } from "./towedRideArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

/** A cart drawn along `legs` from rest, its hitch its own coupling. */
function leader(legs: readonly AutoMovieArchetypeTrajectory.Leg[]) {
  return readArchetypeOperation(AutoMovieArchetypeRide.along(requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "cart" })), {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0,
    cruise: 2,
    endSpeed: 0,
    acceleration: 1,
    deceleration: 1,
    legs,
  }));
}

function yaw(direction: IAutoMovieVector3): number {
  return Math.atan2(direction.x, direction.z);
}

describe("towedRideArchetype", (): void => {
  const straight = leader([{ kind: "straight", length: 12 }]);
  const cart = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "cart" }));

  test("holds the trailer's coupling on the leader's hitch at every second", (): void => {
    const ride = requireArchetypeFixture(towedRideArchetype(straight, "coupling", cart, "coupling"));
    for (const t of [0, 0.4 * ride.duration, ride.duration]) {
      const hitch: IAutoMovieVector3 = straight.frame("coupling", t).translation;
      const coupling: IAutoMovieVector3 = ride.frame("coupling", t).translation;
      assert.ok(
        Math.hypot(hitch.x - coupling.x, hitch.y - coupling.y, hitch.z - coupling.z) < 1e-9,
        `the coupling closes on the hitch at ${t} s`,
      );
    }
  });

  test("keeps a trailer drawn straight on the leader's heading", (): void => {
    const ride = requireArchetypeFixture(towedRideArchetype(straight, "coupling", cart, "coupling"));
    const heading: number = yaw(AutoMovieArchetypeFrame.axis(ride.at(ride.duration).placement, "z"));
    assert.ok(Math.abs(heading) < 1e-9, `${heading} rad is straight ahead`);
  });

  test("lags into a turn and settles back on the leader's heading after it", (): void => {
    const turning = leader([
      { kind: "turn", radius: 6, angle: 90 },
      { kind: "straight", length: 30 },
    ]);
    const ride = requireArchetypeFixture(towedRideArchetype(turning, "coupling", cart, "coupling"));
    const t: number = ride.duration / 4;
    const lead: number = yaw(AutoMovieArchetypeFrame.axis(turning.at(t).placement, "z"));
    const trail: number = yaw(AutoMovieArchetypeFrame.axis(ride.at(t).placement, "z"));
    assert.ok(Math.abs(trail) < Math.abs(lead), `the trailer's ${trail} rad lags the leader's ${lead} rad`);
    const end: number = ride.duration;
    const settled: number = yaw(AutoMovieArchetypeFrame.axis(ride.at(end).placement, "z"));
    const final: number = yaw(AutoMovieArchetypeFrame.axis(turning.at(end).placement, "z"));
    assert.ok(Math.abs(settled - final) < 1e-2, `${settled} rad settles on ${final} rad`);
  });

  test("refuses a line with fewer than its two ends", (): void => {
    const result = towedRideArchetype(straight, "coupling", cart, "coupling", {
      lines: [{ id: "trace", radius: 0.01, points: [{ type: "trailer", trailer: { type: "affordance", affordance: "coupling" } }] }],
    });
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.axis, "trace");
    assert.ok(result.value !== null);
    assert.equal(result.value.duration, straight.duration);
    assert.equal(result.value.geometry(0).tail("trace"), undefined);
    assert.deepEqual(result.value.at(0).lines, []);
  });

  test("reads no tail for a line it was not given", (): void => {
    const ride = requireArchetypeFixture(towedRideArchetype(straight, "coupling", cart, "coupling"));
    assert.equal(ride.geometry(0).tail("trace"), undefined);
  });
});
