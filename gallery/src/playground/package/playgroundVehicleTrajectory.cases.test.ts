import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import { GALLERY_GAITS } from "../data/GALLERY_GAITS";
import { SCENES } from "../../scenes/SCENES";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { playgroundVehicleTrajectory } from "./playgroundVehicleTrajectory";
import { playgroundWaterLaw } from "./playgroundWaterLaw";

/**
 * Every scene object given a trajectory rides from its compiled model
 * capability without reading display expressions or producer-name tables.
 */
describe("playgroundVehicleTrajectory", (): void => {
  test("rides every producer a scene gives a trajectory without reading display expressions", (): void => {
    const failures: string[] = [];
    let ridden: number = 0;
    for (const scene of SCENES) {
      const composition: IPlaygroundComposition | null = scene.composition;
      if (composition === null) continue;
      const oceans: ReturnType<typeof playgroundWaterLaw.oceans> =
        playgroundWaterLaw.oceans(composition);
      assert(oceans.success);
      for (const object of composition.objects ?? []) {
        if (object.trajectory === undefined) continue;
        ++ridden;
        const at: string = `${scene.id} ${object.subject} (${object.producer})`;
        const model = SceneArchetype.model(object);
        assert.ok(ArchetypeRegistry.findTrajectoryExpression(model), at);
        const ride: ReturnType<typeof playgroundVehicleTrajectory> =
          playgroundVehicleTrajectory({ ...object, producer: "renamed" }, { ...model, archetype: "renamed" }, oceans.value);
        if (!ride.success) failures.push(`${at}: ${JSON.stringify(ride.errors)}`);
        else assert.notEqual(ride.value, null, "no trajectory was built");
      }
    }
    assert.ok(ridden > 0, "the catalog rides at least one object");
    assert.deepEqual(failures, []);
  });

  test("preserves execution for producer aliases and non-listed running-gear models", (): void => {
    const straight = { legs: [{ kind: "straight" as const, length: 3 }], cruise: 1.2, acceleration: 1, deceleration: 1 };
    const aliasedChariot: IPlaygroundComposition.IObject = {
      subject: "chariot-alias",
      producer: "createCart.chariot",
      params: { model: "carter161", withersHeight: 1.6 },
      x: 0, z: 0, yaw: 0,
      trajectory: straight,
    };
    const chariotModel = SceneArchetype.model(aliasedChariot);
    assert.equal(ArchetypeRegistry.trajectoryCapability(chariotModel), "vehicle");
    const chariotRide = playgroundVehicleTrajectory(aliasedChariot, chariotModel);
    assert.equal(chariotRide.success, true, chariotRide.success ? undefined : JSON.stringify(chariotRide.errors));

    const aliasedCarriage: IPlaygroundComposition.IObject = {
      subject: "carriage-alias",
      producer: "createCart.carriage",
      params: {
        mass: 500, poleLength: 2.8, floorHeight: 0.55, seatHeight: 0.95, boxHeight: 1.6,
        doorWidth: 0.6, doorHeight: 1.2,
        lineGripHeight: 1.84, lineGripAhead: 0.525, lineGripSpacing: 0.2,
      },
      x: 0, z: 0, yaw: 0,
      trajectory: straight,
    };
    const carriageModel = SceneArchetype.model(aliasedCarriage);
    assert.equal(ArchetypeRegistry.trajectoryCapability(carriageModel), "rigid");
    const carriageRide = playgroundVehicleTrajectory(aliasedCarriage, carriageModel);
    assert.equal(carriageRide.success, true, carriageRide.success ? undefined : JSON.stringify(carriageRide.errors));
  });

  test("names non-carrier models and non-towed tows, and rides without rowing inputs on wheels or separate joints on quadrupeds", (): void => {
    const straight = { legs: [{ kind: "straight" as const, length: 2 }], cruise: 1, acceleration: 1, deceleration: 1 };
    const bench: IPlaygroundComposition.IObject = {
      subject: "bench",
      producer: "createSeat",
      kind: "bench", params: { places: 2, mass: 20, seatWidth: 0.61 },
      x: 0, z: 0, yaw: 0,
      trajectory: straight,
    };
    const benchModel = SceneArchetype.model(bench);
    const benchRide = playgroundVehicleTrajectory(bench, benchModel);
    const waiting = playgroundVehicleTrajectory({
      ...bench,
      trajectory: { ...straight, at: [{ of: "boarding", event: "end" }] },
    }, benchModel);
    assert.ok(!waiting.success);
    assert.equal(waiting.errors[0]?.path, "trajectory.producer");
    assert.equal(benchRide.success, false);
    if (!benchRide.success) assert.equal(benchRide.errors[0]?.path, "trajectory.producer");

    const horseWithJoints: IPlaygroundComposition.IObject = {
      ...SceneBuild.stock("horse", "saddledHorse", 0, 0),
      gait: GALLERY_GAITS.equine,
      trajectory: straight,
      joints: { neck: [{ seconds: 0, value: 0 }, { seconds: 1, value: 10 }] },
    };
    const horseRide = playgroundVehicleTrajectory(horseWithJoints, SceneArchetype.model(horseWithJoints));
    assert.ok(!horseRide.success && horseRide.value !== null);
    assert.deepEqual(horseRide.errors.map(({ path }) => path), ["joints"]);
    assert.ok(Math.abs(horseRide.value.placement(60).position.z - 2) < 1e-3, "the horse covers its route");

    const chariot: IPlaygroundComposition.IObject = {
      subject: "chariot",
      producer: "createChariot",
      params: { model: "carter161", withersHeight: 1.6 },
      x: 0, z: 0, yaw: 0,
      trajectory: { ...straight, water: "pond" },
    };
    const rowingOnChariot = playgroundVehicleTrajectory(chariot, SceneArchetype.model(chariot));
    assert.ok(!rowingOnChariot.success && rowingOnChariot.value !== null);
    assert.deepEqual(rowingOnChariot.errors.map(({ path }) => path), ["trajectory"]);
    assert.ok(Math.abs(rowingOnChariot.value.placement(60).position.z - 2) < 1e-3, "the chariot covers its route");

    const horseLeader: IPlaygroundComposition.IObject = {
      ...SceneBuild.stock("leader", "saddledHorse", 0, 0),
      gait: GALLERY_GAITS.equine,
      trajectory: straight,
    };
    const leaderRide = playgroundVehicleTrajectory(horseLeader, SceneArchetype.model(horseLeader));
    assert.equal(leaderRide.success, true);
    const nonTowed: IPlaygroundComposition.IObject = {
      subject: "bench-tow",
      producer: "createSeat",
      kind: "bench", params: { places: 2, mass: 20, seatWidth: 0.61 },
      x: 0, z: -2, yaw: 0,
      tow: { leader: "leader", site: "hitch" },
    };
    const badTow = playgroundVehicleTrajectory(
      nonTowed,
      SceneArchetype.model(nonTowed),
      undefined,
      leaderRide.success ? leaderRide.value ?? undefined : undefined,
    );
    assert.equal(badTow.success, false);
    if (!badTow.success) assert.equal(badTow.errors[0]?.path, "tow");
  });
});
