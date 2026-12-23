import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

/** The bow's trunk axis: up the topmost bone of the trunk that the rig has, in the world. */
function trunkAxis(bones: IAutoMovieResolvedBones): IAutoMovieVector3 {
  const bone = bones[AutoMovieGeometryBoneIndex.upperChest] ?? bones[AutoMovieGeometryBoneIndex.chest];
  assert.ok(bone, "the rig has a chest");
  return AutoMovieGeometryQuaternion.rotateVector(bone.worldRotation, { x: 0, y: 1, z: 0 });
}

/** Degrees between two unit directions. */
function degreesBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.atan2(
    AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(a, b)),
    AutoMovieGeometryVector3.dot(a, b),
  ) / AutoMovieGeometryQuaternion.DEG2RAD;
}

/** The students bow on one cue after completing their different forms. */
export const checkMartialForms: checkSceneTakes.IReader = {
  scene: "martial-forms",
  takes: [0, 1, 2, 3],
  read: ({ composition, performance }) => {
    const reset = readPerformance.actions(performance, "k2", false).at(-2);
    assert.ok(reset?.program === "stand", "k2 resets to stand before the bow");
    const bows = ["k1", "k2", "k3"].map((subject): number => {
      const bow = readPerformance.actions(performance, subject, false).at(-1);
      const authored = composition.performers.find((person) => person.subject === subject)?.actions.at(-1);
      assert.ok(
        bow?.program === "bow" && authored?.name === "bow",
        `${subject} does not finish with its bow`,
      );
      assert.ok(bow.interval.end > bow.entry, `${subject} has no time to show its bow`);
      const strokeStart = readPerformance.eventTime(bow, "stroke");
      const strokeEnd = readPerformance.eventTime(bow, "strokeLeave");
      assert.ok(
        strokeStart > bow.entry && strokeEnd >= strokeStart && strokeEnd < bow.interval.end,
        `${subject} bow stroke window is out of order`,
      );
      const { degrees } = authored.params as { degrees?: number };
      assert.ok(degrees !== undefined, `${subject}'s bow declares its inclination`);
      const readBones = readPerformance.bones(performance, subject);
      const upright: IAutoMovieVector3 = trunkAxis(readBones(bow.entry));
      for (const time of [strokeStart, (strokeStart + strokeEnd) / 2, strokeEnd]) {
        const inclined: number = degreesBetween(upright, trunkAxis(readBones(time)));
        assert.ok(
          Math.abs(inclined - degrees) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
          `${subject} bows by ${inclined.toFixed(1)} degrees at ${time} s, not by ${degrees}`,
        );
      }
      const left: number = degreesBetween(upright, trunkAxis(readBones(bow.interval.end)));
      assert.ok(
        left <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
        `${subject} stays ${left.toFixed(1)} degrees inclined after the bow`,
      );
      return bow.entry;
    });
    assert.deepEqual(bows, [reset.interval.end, reset.interval.end, reset.interval.end]);
  },
};
