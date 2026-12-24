import { AutoMovieCompiler } from "@automovie/compiler";
import { qclose, vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BakedTake } from "../../baked/BakedTake";
import { playgroundVehicleTrajectory } from "../../playground/package/playgroundVehicleTrajectory";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SCENE_FPS } from "../../scenes/SCENE_FPS";
import { SceneTrack } from "../../scenes/SceneTrack";
import { SCENE_CHARIOT_DRIVE } from "../../scenes/data/SCENE_CHARIOT_DRIVE";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import type { ITake } from "../structures/ITake";
import { TakeCompute } from "./TakeCompute";

test("editing one figure's bind pose leaves its twin and later takes intact", () => {
  const composition: IPlaygroundComposition = {
    version: 3, seed: "cast", mutuals: [],
    performers: [0, 1].map((x) => ({
      subject: "actor" + x, x, z: 0, yaw: 30 * x, body: "m1", proficiency: "trained",
      actions: [{ name: "stand", params: { hold: 0.4 } }],
    })),
  };
  const first = TakeCompute.take(composition, 24);
  assert.ok("track" in first);
  const original = BakedTake.encode(first);
  const [left, right] = first.figures;
  assert.ok(left && right);
  const x = right.bones[0]!.position[0];
  left.bones[0]!.position[0] = x + 1;
  first.track.orders[0]![0] = "edited";
  assert.equal(right.bones[0]!.position[0], x);
  assert.equal(first.track.orders[1]![0], right.bones[0]!.bone);
  const replay = TakeCompute.take(composition, 24);
  assert.ok("track" in replay);
  assert.deepEqual(BakedTake.encode(replay), original);
});

/** Both horses retain their local stride on every recorded frame through the halt. */
test("baked animal parts follow the same moving links as the live ride", (): void => {
  const scene: IPlaygroundComposition = SCENE_CHARIOT_DRIVE.composition!;
  const take: ReturnType<typeof TakeCompute.take> = TakeCompute.take(scene, SCENE_FPS);
  assert("track" in take, "track" in take ? undefined : take.message);
  const baked: ITake = BakedTake.decode(BakedTake.encode(take));
  // Nearest integer packing moves a coordinate by at most half a unit.
  const positionError: number = 0.5 / SceneTrack.POSITION_SCALE + Number.EPSILON * 4;
  // Four rounded components give at most one unit of Euclidean error.
  // Normalization at most doubles it. The dot deficit is half its square.
  const angleError: number = 4 / SceneTrack.ROTATION_SCALE;
  const track: SceneTrack.IPrepared = SceneTrack.prepare(baked.track);
  const horses = ["near", "off"].map((subject): {
    subject: string;
    carried: Set<string>;
    group: number;
    ride: playgroundVehicleTrajectory.ITrajectory;
    start?: IAutoMovieVector3;
    strides: boolean;
  } => {
    const horse: IPlaygroundComposition.IObject = scene.objects!.find((o) => o.subject === subject)!;
    const ride: ReturnType<typeof playgroundVehicleTrajectory> =
      playgroundVehicleTrajectory(horse, SceneArchetype.model(horse));
    assert(ride.success && ride.value);
    const carried: Set<string> = new Set(ride.value.linkParts);
    const group: number = baked.figures.length + baked.props.indexOf(subject);
    return { subject, carried, group, ride: ride.value, strides: false };
  });
  for (let frame: number = 0; frame < baked.track.frames; ++frame) {
    const seconds: number = Math.min(frame / SCENE_FPS, baked.duration);
    const placements: SceneTrack.IPlacement[][] = track.sample(seconds);
    for (const horse of horses) {
      const { subject, carried, group, ride } = horse;
      const shown: SceneTrack.IPlacement[] = placements[group]!;
      const local: Map<string, SceneTrack.IPlacement> = new Map(shown.map((p) => [p.bone, p]));
      for (const part of ride.model(seconds, {}).parts) {
        if (!carried.has(part.id)) continue;
        const read: SceneTrack.IPlacement | undefined = local.get(SceneTrack.PROP_PART + part.id);
        const at: string = `${subject} ${part.id} at ${seconds} s`;
        assert(read && part.transform, at);
        assert(vclose(read.position, part.transform.translation, positionError), at);
        assert(qclose(read.rotation, part.transform.rotation, angleError), at);
        if (part.id === "leftForeCannon") {
          horse.start ??= read.position;
          if (!vclose(horse.start, read.position, 2 * positionError)) horse.strides = true;
        }
      }
    }
  }
  for (const { subject, strides } of horses)
    assert(strides, `${subject} moves its foreleg relative to the trunk`);
});

/** A moving vehicle whose joint opens mid-film and returns to rest keeps its part motion. */
test("baked moving vehicle parts record intermediate-only joint travel", (): void => {
  const composition: IPlaygroundComposition = {
    version: 3,
    seed: "car-door-intermediate",
    mutuals: [],
    performers: [{
      subject: "observer", x: -2, z: 0, yaw: 0, body: "m1", proficiency: "trained",
      actions: [{ name: "stand", params: { hold: 1 } }],
    }],
    objects: [{
      ...SceneBuild.stock("car", "sedan", 0, 0),
      trajectory: {
        at: 2,
        cruise: 1,
        acceleration: 1,
        deceleration: 1,
        legs: [{ kind: "straight", length: 2 }],
      },
      joints: {
        driverDoor: [
          { seconds: 0, value: 0 },
          { seconds: 0.5, value: 30 },
          { seconds: 1, value: 0 },
        ],
      },
    }],
  };
  const take = TakeCompute.take(composition, 12);
  assert("track" in take, "track" in take ? undefined : take.message);
  const group: number = take.figures.length + take.props.indexOf("car");
  const track: SceneTrack.IPrepared = SceneTrack.prepare(take.track);
  const at = (seconds: number): Map<string, SceneTrack.IPlacement> =>
    new Map(track.sample(seconds)[group]!.map((placement) => [placement.bone, placement]));
  const start = at(0);
  const mid = at(0.5);
  const end = at(1);
  const moved: string[] = [...start.keys()].filter(
    (bone) => bone.startsWith(SceneTrack.PROP_PART) &&
      !qclose(start.get(bone)!.rotation, mid.get(bone)!.rotation, 1e-4),
  );
  assert(moved.length > 0, "intermediate door opening moves baked car door parts");
  for (const bone of moved)
    assert(qclose(start.get(bone)!.rotation, end.get(bone)!.rotation, 1e-4), `${bone} returns to rest at end`);

  const invalid = TakeCompute.take({
    ...composition,
    objects: [{
      ...composition.objects![0]!,
      joints: {
        driverDoor: [
          { seconds: 0, value: 0 },
          { seconds: 0.5, value: 180 },
          { seconds: 1, value: 0 },
        ],
      },
    }],
  }, 12);
  assert(!("track" in invalid), "out-of-range intermediate joint travel is an error");
  assert(invalid.errors !== undefined && invalid.errors.length > 0, "the take keeps the underlying finding");
  assert(invalid.take !== null, "the car stays drawn");
  assert.deepEqual(invalid.take.errors, invalid.errors);
  assert.deepEqual(invalid.take.props, take.props);
  assert.equal(invalid.take.track.frames, take.track.frames);
});

test("reusing one bounded compiler across distinct compositions matches fresh takes byte for byte", (): void => {
  const firstComp: IPlaygroundComposition = {
    version: 3, seed: "shared-a", mutuals: [],
    performers: [{
      subject: "a", x: 0, z: 0, yaw: 0, body: "m1", proficiency: "trained",
      actions: [{ name: "stand", params: { hold: 0.4 } }],
    }],
  };
  const secondComp: IPlaygroundComposition = {
    version: 3, seed: "shared-b", mutuals: [],
    performers: [{
      subject: "b", x: 0.5, z: -0.2, yaw: 45, body: "m1", proficiency: "trained",
      actions: [{ name: "stand", params: { hold: 0.5 } }],
    }],
  };
  const freshFirst = TakeCompute.take(firstComp, SCENE_FPS);
  const freshSecond = TakeCompute.take(secondComp, SCENE_FPS);
  assert.ok("track" in freshFirst && "track" in freshSecond);
  const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
  try {
    const sharedFirst = TakeCompute.take(firstComp, SCENE_FPS, undefined, undefined, undefined, undefined, compiler);
    const sharedSecond = TakeCompute.take(secondComp, SCENE_FPS, undefined, undefined, undefined, undefined, compiler);
    assert.ok("track" in sharedFirst && "track" in sharedSecond);
    assert.deepEqual(BakedTake.encode(sharedFirst), BakedTake.encode(freshFirst));
    assert.deepEqual(BakedTake.encode(sharedSecond), BakedTake.encode(freshSecond));
  } finally {
    compiler.close();
  }
});
