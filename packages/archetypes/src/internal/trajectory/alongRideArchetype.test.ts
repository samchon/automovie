import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeElevator } from "../../architecture/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { alongRideArchetype } from "./alongRideArchetype";

const CAR = AutoMovieArchetypeElevator.create(undefined, 7);
const OTHER = AutoMovieArchetypeElevator.create(undefined, 8);
// 20 m straight, 4 m/s throughout.
const TRAJECTORY: AutoMovieArchetypeTrajectory.ITrajectory = {
  start: { x: 1, z: 2, heading: 0 },
  legs: [{ kind: "straight", length: 20 }],
  cruise: 4,
  startSpeed: 4,
  endSpeed: 4,
};
const PLAN: AutoMovieArchetypeTrajectory.IPlan = AutoMovieArchetypeTrajectory.plan(CAR.archetype, TRAJECTORY);
const TIMES: readonly number[] = [0, 1, 2.5, PLAN.end];
const close = (a: number, b: number, what: string): void => assert.ok(Math.abs(a - b) <= 1e-12, `${what}: ${a} is not ${b}`);

/** Assert a frame stands at a contact's rest frame carried by a placement. */
function carried(frame: IAutoMovieTransform, placement: IAutoMovieTransform, rest: IAutoMovieTransform, what: string): void {
  const at = AutoMovieArchetypeFrame.point(placement, rest.translation);
  close(frame.translation.x, at.x, `${what} x`);
  close(frame.translation.y, at.y, `${what} y`);
  close(frame.translation.z, at.z, `${what} z`);
}

test("rides the planned placement and state, and carries each contact on it", (): void => {
  const ride = alongRideArchetype(CAR, TRAJECTORY);
  close(ride.duration, 5, "20 m at 4 m/s");
  for (const t of TIMES) {
    const state = PLAN.at(t);
    const sample = ride.at(t);
    assert.deepEqual(sample.placement, state.placement, `${t}`);
    assert.deepEqual(sample.trajectory, state, `${t}`);
    assert.equal(sample.archetype, CAR);
    carried(ride.frame("floor", t), state.placement, CAR.affordance("floor").frame, `floor at ${t}`);
  }
});

test("takes a given plan as it is", (): void => {
  const ride = alongRideArchetype(CAR, PLAN);
  assert.equal(ride.plan, PLAN);
  assert.equal(ride.duration, PLAN.end);
});

test("places and frames the posed model where a pose is given, keeping the planned state", (): void => {
  const lift = (placement: IAutoMovieTransform): IAutoMovieTransform => ({
    ...placement,
    translation: { ...placement.translation, y: placement.translation.y + 1 },
  });
  const held: IAutoMovieTransform = { translation: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
  const ride = alongRideArchetype(CAR, PLAN, (state) => ({
    archetype: OTHER,
    placement: lift(state.placement),
    frame: (id) => (id === "floor" ? held : undefined),
  }));
  for (const t of TIMES) {
    const state = PLAN.at(t);
    const sample = ride.at(t);
    assert.deepEqual(sample.placement, lift(state.placement));
    assert.deepEqual(sample.trajectory, state);
    assert.equal(sample.archetype, OTHER);
    carried(ride.frame("floor", t), lift(state.placement), held, `posed floor at ${t}`);
    carried(ride.frame("entrance", t), lift(state.placement), OTHER.affordance("entrance").frame, `posed entrance at ${t}`);
  }
});

test("merges the given instants with the plan's in time order", (): void => {
  const ride = alongRideArchetype(CAR, PLAN, undefined, [
    { time: 4, label: "late" },
    { time: 0.5, label: "early" },
  ]);
  assert.equal(ride.instants.length, PLAN.instants.length + 2);
  for (const [k, instant] of ride.instants.entries()) if (k > 0) assert.ok(instant.time >= (ride.instants[k - 1]?.time ?? Infinity), `${k}`);
  for (const label of ["early", "late"]) assert.ok(ride.instants.some((instant) => "label" in instant && instant.label === label), label);
});
