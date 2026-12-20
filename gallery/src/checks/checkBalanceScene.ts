import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { strict as assert } from "node:assert";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** Read distinct response plans, planted slip support and the bus's real cue. */
export const checkBalanceScene: checkSceneTakes.IReader = {
  scene: "shove-and-topple",
  takes: [0, 2],
  read({ performance }): void {
    const track = readPerformance.actions(performance, "walker", false);
    const slip = track.find(({ program }) => program === "slipOnIce");
    assert(slip);
    const start = readPerformance.eventTime(slip, "slipped");
    const caught = readPerformance.eventTime(slip, "caught");
    const pose = readPerformance.bones(performance, "walker");
    const travel = (part: "leftFoot" | "rightFoot"): number => {
      const index = AutoMovieGeometryBoneIndex[part];
      return AutoMovieGeometryVector3.distance(pose(start)[index]!.worldPosition, pose(caught)[index]!.worldPosition);
    };
    assert(travel("leftFoot") > AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    assert(travel("rightFoot") <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    assert(readPerformance.eventTime(slip, "recovered") > caught);
    const responses = track.filter(({ program }) => program === "perturb");
    assert.equal(responses.length, 3);
    for (const [index, event] of ["peak", "caught", "down"].entries())
      assert(readPerformance.eventTime(responses[index]!, event) >= responses[index]!.interval.start);

    const brake = readPerformance.instant(performance, "bus:trajectory", "brake");
    const aisle = readPerformance.site(performance, "bus", "aisle");
    for (const subject of ["near", "far"]) {
      const actions = readPerformance.actions(performance, subject, false);
      const ride = actions.find(({ program }) => program === "ride");
      const reaction = actions.find(({ program }) => program === "perturb");
      assert(ride && reaction);
      assert(Math.abs(reaction.interval.start - brake - 0.01) <= 1e-9);
      assert(reaction.events.some(({ name }) =>
        name === "peak" || name === "caught" || name === "down",
      ));
      const riding = readPerformance.eventTime(ride, "riding");
      const beforeBrake = brake - 0.1;
      const read = readPerformance.bones(performance, subject);
      const hips = AutoMovieGeometryBoneIndex.hips;
      const at = (time: number) => read(time)[hips]!.worldPosition;
      assert(beforeBrake > riding);
      assert(at(beforeBrake).z - at(riding).z > 1, "the passenger moves with the actual bus");
      assert(Math.abs(
        at(beforeBrake).z - requireSceneResult(aisle(beforeBrake)).position.z -
        (at(riding).z - requireSceneResult(aisle(riding)).position.z),
      ) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, "the standing marker follows the aisle's world frame");
    }
  },
};
