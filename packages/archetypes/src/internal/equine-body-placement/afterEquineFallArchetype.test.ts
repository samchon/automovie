import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieArchetypeError, IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineLibertyCue } from "../../animals/equine/AutoMovieArchetypeEquineLibertyCue";
import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { posedQuadrupedBarrel } from "../quadruped-anatomy/posedQuadrupedBarrel";
import { EQUINE_FALL_SPEED } from "./EQUINE_FALL_SPEED";
import { afterEquineFallArchetype } from "./afterEquineFallArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

describe("afterEquineFallArchetype", (): void => {
  const horse = requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack: "bare" }, 63));
  const front = posedQuadrupedBarrel(horse, "trunk").to;
  const rear = posedQuadrupedBarrel(horse, "hindquarters").to;
  const restPitch: number = (Math.atan2(front.y - rear.y, front.z - rear.z) * 180) / Math.PI;
  const trajectory = {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0,
    cruise: 5,
    endSpeed: 0,
    acceleration: 2,
    deceleration: 2,
    legs: [{ kind: "straight", length: 40 }],
  } satisfies Parameters<typeof AutoMovieArchetypeRide.along>[1];
  const ride = readArchetypeOperation(AutoMovieArchetypeRide.along(horse, trajectory));
  // Mid-ride, cruising at 5 m/s.
  const from: number = ride.duration / 2;
  const cue: AutoMovieArchetypeEquineLibertyCue.IFall = {
    from,
    drop: 0.5,
    slide: 3,
    prepared: true,
    rest: {
      loweringSeconds: 2,
      restingSeconds: 1,
      risingSeconds: 2,
      restPitch,
      windows: {
        body: { startShare: 0, endShare: 1 },
        fore: { startShare: 0, endShare: 1 },
        hind: { startShare: 0, endShare: 1 },
      },
      folded: {
        fore: { thirdDegrees: -110, fourthDegrees: 5, support: "projected" },
        hind: { thirdDegrees: -105, fourthDegrees: 55, support: "projected" },
      },
    },
    lateral: { rollDegrees: 90, tuckDegrees: 45, side: "left", turnSeconds: 1, holdSeconds: 2, offset: 0 },
  };

  test("starts mid-ride from the cruising speed", (): void => {
    assert.equal(ride.plan.at(from).speed, 5);
    assert.ok(5 <= EQUINE_FALL_SPEED);
  });

  test("refuses unprepared ground, a start outside the ride, a halted or too fast horse, an empty slide and a drop outside it", (): void => {
    // At 5 m/s a 3 m slide stops in 2 × 3 / 5 = 1.2 s.
    const cases: AutoMovieArchetypeEquineLibertyCue.IFall[] = [
      { ...cue, prepared: false },
      { ...cue, from: -1 },
      { ...cue, from: ride.duration },
      { ...cue, slide: 0 },
      { ...cue, drop: 0 },
      { ...cue, drop: 1.25 },
    ];
    for (const each of cases) {
      const refused = afterEquineFallArchetype(horse, ride, each);
      assert.ok(!refused.success);
      assert.equal(refused.value, ride);
      assert.equal(refused.errors[0]?.domain, "archetype");
    }
    const fast = readArchetypeOperation(AutoMovieArchetypeRide.along(horse, { ...trajectory, cruise: EQUINE_FALL_SPEED + 1, acceleration: 4, deceleration: 4, legs: [{ kind: "straight", length: 80 }] }));
    const fastFall = afterEquineFallArchetype(horse, fast, { ...cue, from: fast.duration / 2 });
    assert.ok(!fastFall.success);
    assert.equal(fastFall.errors[0]?.path, "$input.speed");
    assert.equal(fastFall.value, fast);
  });

  test("supports both the shoulder and hip on the chosen side throughout the slide", (): void => {
    for (const side of ["left", "right"] as const) {
      const fall: typeof ride = requireArchetypeFixture(
        afterEquineFallArchetype(horse, ride, { ...cue, lateral: { ...cue.lateral, side } }),
      );
      for (const elapsed of [1.2, 0.5, 0.75, 0.5]) {
        const sample: ReturnType<typeof ride.at> = fall.at(from + elapsed);
        for (const id of [side + "ForeHumerus", side + "HindFemur"]) {
          const part: IAutoMovieModelPart | undefined = sample.archetype.parts.find(
            (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
          );
          assert.ok(part?.transform && part.geometry.type === "primitive");
          const shape: typeof part.geometry.shape = part.geometry.shape;
          assert.ok(shape.type === "capsule");
          const world: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
            sample.placement, part.transform,
          );
          // The joint centre is the rod's -Y end. Its sphere must touch the
          // ground within the lateral planner's 1 nm contact precision.
          const y: number = world.translation.y + AutoMovieCoreQuaternion.rotateVectorY(
            world.rotation, { x: 0, y: -shape.height / 2, z: 0 },
          );
          assert.ok(Math.abs(y - shape.radius) <= 1e-9, id);
        }
      }
      const tilted: ReturnType<typeof afterEquineFallArchetype> =
        afterEquineFallArchetype(horse, ride, {
          ...cue, lateral: { ...cue.lateral, side, rollDegrees: 89 },
        });
      assert.ok(!tilted.success && tilted.errors.some(
        (error: IAutoMovieArchetypeError): boolean => error.axis === "rollDegrees",
      ));
    }
  });

  test("marks the fall's start, its drop and its stop", (): void => {
    const fall = requireArchetypeFixture(afterEquineFallArchetype(horse, ride, cue));
    const marks = fall.instants.filter((instant): boolean => instant.label.startsWith("fall:"));
    assert.deepEqual(marks, [
      { time: from, label: "fall:start" },
      { time: from + 0.5, label: "fall:down" },
      { time: from + 1.2, label: "fall:stop" },
    ]);
  });
});
