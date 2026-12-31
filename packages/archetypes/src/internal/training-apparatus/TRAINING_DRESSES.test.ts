import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";
import { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { assertDetailReach } from "../test/archetypes/assertDetailReach";
import { drawnPoints } from "../test/archetypes/drawnPoints";

const ONE_OF_EACH: readonly (readonly [
  name: string, create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration, part: string, limit: number,
])[] = [
  ["balance beam", (options) => AutoMovieArchetypeBalanceBeam.create({ ...GYM_INPUTS.balanceBeam, ...options }, 1), "beam", 0.003],
  ["balancing pole", (options) => AutoMovieArchetypeBalancePole.create({ ...GYM_INPUTS.balancePole, ...options }, 1), "pole", 0.001],
  ["boxing glove", (options) => AutoMovieArchetypeBoxingGlove.create({ ...GYM_INPUTS.boxing, ...options }, 1), "cuff", 0.003],
  ["climbing rope", (options) => AutoMovieArchetypeClimbingRope.create({ ...GYM_INPUTS.climbingRope, ...options }, 1), "rope", 0.001],
  ["yoga mat", (options) => AutoMovieArchetypeExerciseMat.create({ kind: "yoga", ...options }, 1), "mat", 0.001],
  ["heavy bag", (options) => AutoMovieArchetypeHeavyBag.create({ ...GYM_INPUTS.heavyBag, ...options }, 1), "bag", 0.003],
  ["parallel bars", (options) => AutoMovieArchetypeParallelBars.create({ ...GYM_INPUTS.parallel.parallelBars, ...options }, 1), "girder-left", 0.001],
  ["pull-up bar", (options) => AutoMovieArchetypePullUpBar.create({ ...GYM_INPUTS.pullUpBar.gym, ...options }, 1), "bar", 0.001],
  ["boxing ring", (options) => AutoMovieArchetypeRing.create({ ...GYM_INPUTS.ring, ...options }, 1), "platform", 0.001],
  ["rowing machine", (options) => AutoMovieArchetypeRowingMachine.create({ ...GYM_INPUTS.rower, ...options }, 1), "fan", 0.004],
  ["push sled", (options) => AutoMovieArchetypeSled.create({ ...GYM_INPUTS.sled, ...options }, 1), "base", 0.001],
  ["springboard", (options) => AutoMovieArchetypeSpringboard.create({ ...GYM_INPUTS.springboard, ...options }, 1), "board", 0.003],
  ["still rings", (options) => AutoMovieArchetypeStillRings.create({ ...GYM_INPUTS.rings, ...options }, 1), "beam", 0.001],
  ["stilt", (options) => AutoMovieArchetypeStilt.create({ ...GYM_INPUTS.stilt, ...options }, 1), "platform", 0.001],
  ["trampoline", (options) => AutoMovieArchetypeTrampoline.create({ ...GYM_INPUTS.trampoline, ...options }, 1), "bed", 0.001],
  ["wooden dummy", (options) => AutoMovieArchetypeWoodenDummy.create({ ...GYM_INPUTS.woodenDummy, ...options }, 1), "trunk", 0.002],
];

describe("high detail of the training apparatus", (): void => {
  for (const [name, create, part, limit] of ONE_OF_EACH)
    test(name, (): void => assertDetailReach(create, part, limit));

  test("a saddle is broad behind and narrow at its nose", (): void => {
    const create = (options: AutoMovieArchetypeDetail.IOptions) =>
      AutoMovieArchetypeExerciseBike.create({ ...GYM_INPUTS.bike, ...options }, 1);
    assertDetailReach(create, "saddle", 0.001);
    const saddle = drawnPoints(create({ detail: "high" }))("saddle");
    const nose = Math.max(...saddle.map(({ z }) => z));
    const half = GYM_INPUTS.bike.saddleWidth / 2;
    const width = (points: typeof saddle): number => Math.max(...points.map(({ x }) => Math.abs(x)));
    assert.ok(width(saddle.filter(({ z }) => z > nose - 0.03 * GYM_INPUTS.bike.saddleDepth)) < 0.4 * half);
    assert.ok(Math.abs(width(saddle) - half) < 0.001);
  });
});
