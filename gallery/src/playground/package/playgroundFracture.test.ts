import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { SCENE_BREAKAWAY } from "../../scenes/data/SCENE_BREAKAWAY";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import type { IPlaygroundEntityLaw } from "../structures/IPlaygroundEntityLaw";
import { playgroundFracture } from "./playgroundFracture";

/** Count distinct part lists while seeking across both holds and the moving interval. */
test("an intact carton and its resting pieces each reuse one prepared layout", (): void => {
  const composition: IPlaygroundComposition = SCENE_BREAKAWAY.composition!;
  const motion: IPlaygroundComposition.IEntityMotion = composition.entityMotion!;
  const law: IPlaygroundEntityLaw = motion.laws[0]!;
  assert(law.name === "AutoMovieMotionProp.fracture");
  const carton: IPlaygroundComposition.IObject = composition.objects!.find(
    ({ subject }): boolean => subject === law.subject,
  )!;
  const { plan, fracture } = playgroundFracture(
    law, carton, SceneArchetype.model(carton), motion.end, composition.seed,
  );
  assert(fracture && "impact" in fracture);
  const intact: Set<readonly IAutoMovieModelPart[]> = new Set();
  const resting: Set<readonly IAutoMovieModelPart[]> = new Set();
  // The last half-second is a static hold in the published carton study.
  for (const offset of [0, 0.25, 0.5, 0.125, 0]) {
    resting.add(plan.at(motion.end - offset).parts);
    const moving: readonly IAutoMovieModelPart[] = plan.at(fracture.impact + 0.05).parts;
    intact.add(plan.at(offset).parts);
    assert(!resting.has(moving) && !intact.has(moving));
  }
  assert.equal(resting.size, 1, "the settled fragments were rebuilt");
  assert.equal(intact.size, 1, "the intact layout was rebuilt");
  assert(!resting.has(fracture.parts));
});
