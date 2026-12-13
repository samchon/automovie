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
import type { ITake } from "../structures/ITake";
import { TakeCompute } from "./TakeCompute";

/** Both horses retain their local stride on every recorded frame through the halt. */
test("baked animal parts follow the same moving links as the live ride", (): void => {
  const scene: IPlaygroundComposition = SCENE_CHARIOT_DRIVE.composition!;
  const take: ReturnType<typeof TakeCompute.take> = TakeCompute.take(scene, SCENE_FPS);
  assert("track" in take);
  const baked: ITake = BakedTake.decode(BakedTake.encode(take));
  // Nearest integer packing moves a coordinate by at most half a unit.
  const positionError: number = 0.5 / SceneTrack.POSITION_SCALE + Number.EPSILON * 4;
  // Four rounded components give at most one unit of Euclidean error.
  // Normalization at most doubles it. The dot deficit is half its square.
  const dotError: number = 2 / SceneTrack.ROTATION_SCALE ** 2;
  for (const subject of ["near", "off"]) {
    const horse: IPlaygroundComposition.IObject = scene.objects!.find((o) => o.subject === subject)!;
    const ride: ReturnType<typeof playgroundVehicleTrajectory> =
      playgroundVehicleTrajectory(horse, SceneArchetype.model(horse));
    assert(ride.success && ride.value?.plan);
    const carried: Set<string> = new Set(ride.value.plan.entity.bodies.flatMap(({ parts }) => parts));
    const group: number = baked.figures.length + baked.props.indexOf(subject);
    let start: IAutoMovieVector3 | undefined;
    let strides: boolean = false;
    for (let frame: number = 0; frame < baked.track.frames; ++frame) {
      const seconds: number = Math.min(frame / SCENE_FPS, baked.duration);
      const shown: SceneTrack.IPlacement[] = SceneTrack.sample(baked.track, seconds)[group]!;
      const local: Map<string, SceneTrack.IPlacement> = new Map(shown.map((p) => [p.bone, p]));
      for (const part of ride.value.model(seconds, {}).parts) {
        if (!carried.has(part.id)) continue;
        const read: SceneTrack.IPlacement | undefined = local.get(SceneTrack.PROP_PART + part.id);
        const at: string = `${subject} ${part.id} at ${seconds} s`;
        assert(read && part.transform, at);
        assert(vclose(read.position, part.transform.translation, positionError), at);
        assert(qclose(read.rotation, part.transform.rotation, dotError), at);
        if (part.id === "leftForeCannon") {
          start ??= read.position;
          if (!vclose(start, read.position, 2 * positionError)) strides = true;
        }
      }
    }
    assert(strides, `${subject} moves its foreleg relative to the trunk`);
  }
});
