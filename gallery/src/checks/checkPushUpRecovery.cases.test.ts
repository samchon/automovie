import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SceneTake } from "../scenes/SceneTake";
import { SCENES_WORKOUT } from "../scenes/data/SCENES_WORKOUT";
import { readPerformance } from "../takes/package/readPerformance";
import { requireSceneResult } from "./requireSceneResult";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

test("the stretch after decline push-ups keeps both feet planted", () => {
  const scene = SCENES_WORKOUT.find(({ id }) => id === "push-up-ladder")!;
  assert.ok(scene.composition);
  const cast = SceneTake.apply(scene.composition, scene.takes[0]!);
  const mo = cast.performers.find(({ subject }) => subject === "mo")!;
  const { performance } = requireSceneResult(
    PlaygroundPerformance.prepare({ ...cast, performers: [mo] }),
  );
  const stretch = readPerformance.actions(performance, "mo", false).find(
    ({ program }) => program === "drillDrill",
  );
  assert.ok(stretch);
  const bones = readPerformance.bones(performance, "mo");
  const segments = readPerformance.colliderSegments(compiler, mo.body, "mo");
  const entry = bones(stretch.interval.start);
  for (const side of ["left", "right"] as const) {
    const sole = readPerformance.prepareBoneSite(
      compiler,
      mo.body,
      side === "left" ? "soleLeft" : "soleRight",
      "mo",
    );
    const planted = sole.at(entry).point;
    const feet = ([`${side}Foot`, `${side}Toes`] as const).flatMap((name) =>
      segments
        .filter(({ bone }) => bone === name)
        .map(({ shapes }) => ({
          bone: AutoMovieGeometryBoneIndex[name],
          bounds: shapes.map(AutoMovieGeometryPhysics.preparePhysicalShapeBoundsLowest),
        })),
    );
    for (const time of [
      stretch.interval.end,
      stretch.interval.start,
      (stretch.interval.start + stretch.interval.end) / 2,
      stretch.interval.end,
    ]) {
      const pose = bones(time);
      const slip = AutoMovieGeometryVector3.distance(sole.at(pose).point, planted);
      assert.ok(
        slip <= AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
        `${side} at ${time} slipped ${slip} m`,
      );
      let height = Infinity;
      for (const segment of feet) {
        const bone = pose[segment.bone]!;
        const frame = {
          position: bone.worldPosition,
          rotation: bone.worldRotation,
        };
        for (const lowest of segment.bounds)
          height = Math.min(height, lowest(frame));
      }
      assert.ok(
        height >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID &&
          height <= AutoMovieGeometryFilmToleranceOperations.FILM_BEARING,
        `${side} at ${time} clearance ${height} m`,
      );
    }
  }
});
