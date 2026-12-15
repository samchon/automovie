import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import assert from "node:assert/strict";

import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** Read the approach and both performers' responses on the played clock. */
export const checkKickboxingRound: checkSceneTakes.IReader = {
  scene: "kickboxing-round",
  takes: [0, 1, 2, 3],
  read: ({ performance }) => {
    const red = performance.bones("red");
    const blue = performance.bones("blu");
    const hips = AutoMovieCoreBoneIndex.hips;
    function separation(time: number): number {
      return AutoMovieCoreVector3.distance(red(time)[hips]!.worldPosition, blue(time)[hips]!.worldPosition);
    }
    const jab = requireSceneResult(performance.time({ of: "kr-jab", event: "impact" }));
    const last = requireSceneResult(performance.time({ of: "kr-ko", event: "impact" }));
    const counter = performance.segments("blu").find(({ name }) => name === "teep");
    const fall = performance.segments("blu").find(({ name }) => name === "knockdown");
    assert(separation(jab) < separation(0), "the performers close the opening gap");
    assert(counter && jab < counter.entryTime && counter.end <= last, "Kai counters before the last kick");
    assert(fall && Math.abs(fall.offset - last) <= 1e-9, "Kai reacts on the last impact");
  },
};
