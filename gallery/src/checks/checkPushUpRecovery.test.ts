import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieMotionHumanFoot } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SceneTake } from "../scenes/SceneTake";
import { SCENES_WORKOUT } from "../scenes/data/SCENES_WORKOUT";
import { requireSceneResult } from "./requireSceneResult";

test("the stretch after decline push-ups keeps both feet planted", () => {
  const scene = SCENES_WORKOUT.find(({ id }) => id === "push-up-ladder")!;
  assert.ok(scene.composition);
  const cast = SceneTake.apply(scene.composition, scene.takes[0]!);
  const mo = cast.performers.find(({ subject }) => subject === "mo")!;
  const { performance } = requireSceneResult(
    PlaygroundPerformance.prepare({ ...cast, performers: [mo] }),
  );
  const stretch = performance.segments("mo").find(({ name }) => name === "stretch");
  assert.ok(stretch);
  const { body } = stretch.context;
  const bones = performance.bones("mo");
  const entry = bones(stretch.offset);
  for (const side of ["left", "right"] as const) {
    const socket = body.surfaces.sockets[side === "left" ? "soleLeft" : "soleRight"];
    const sole = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket);
    const index = AutoMovieGeometryBoneIndex[socket.bone];
    const planted = sole(entry[index]!);
    const feet = ([`${side}Foot`, `${side}Toes`] as const).flatMap((name) =>
      body.colliders.segments
        .filter(({ bone }) => bone === name)
        .map(({ offset, rotation, shapes }) => ({
          bone: AutoMovieGeometryBoneIndex[name],
          offset,
          rotation,
          bounds: shapes.map(AutoMovieGeometryPhysics.preparePhysicalShapeBoundsLowestFromParent),
        })),
    );
    for (const time of [
      stretch.end,
      stretch.offset,
      (stretch.offset + stretch.end) / 2,
      stretch.end,
    ]) {
      const pose = bones(time);
      const slip = AutoMovieGeometryVector3.distance(sole(pose[index]!), planted);
      assert.ok(slip <= AutoMovieCoreFilmTolerance.SLIP, `${side} at ${time} slipped ${slip} m`);
      let height = Infinity;
      for (const segment of feet) {
        const bone = pose[segment.bone]!;
        const y = bone.worldPosition.y + AutoMovieGeometryQuaternion.rotateVectorY(
          bone.worldRotation,
          segment.offset,
        );
        const rotation = AutoMovieGeometryQuaternion.multiply(bone.worldRotation, segment.rotation);
        for (const lowest of segment.bounds)
          height = Math.min(height, lowest(y, rotation));
      }
      assert.ok(
        height >= -AutoMovieCoreFilmTolerance.RIGID && height <= AutoMovieMotionHumanFoot.BEARING,
        `${side} at ${time} clearance ${height} m`,
      );
    }
  }
});
