import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHorseArchetype } from "./createHorseArchetype";

test("lays the saddled stirrup's 50 mm tread on its own iron", (): void => {
  const horse = createHorseArchetype({ tack: "saddle" });
  assert.equal(horse.affordance("leftStirrup").materialPart, "stirrup-left");
  const depth: number = AutoMovieEngineVector3.distance(
    horse.site("leftStirrup", 0.5, 0).translation,
    horse.site("leftStirrup", 0.5, 1).translation,
  );
  assert.ok(Math.abs(depth - 0.05) <= 1e-12, `tread depth ${depth} m`);
});
