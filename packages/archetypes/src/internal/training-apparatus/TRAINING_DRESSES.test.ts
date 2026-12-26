import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeBalanceBeam as BalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeBalancePole as BalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";
import { AutoMovieArchetypeBoxingGlove as BoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypeClimbingRope as ClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeExerciseBike as ExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeExerciseMat as ExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeHeavyBag as HeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeParallelBars as ParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePullUpBar as PullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { AutoMovieArchetypeRing as Ring } from "../../models/gym/AutoMovieArchetypeRing";
import { AutoMovieArchetypeRowingMachine as RowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSled as Sled } from "../../models/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeSpringboard as Springboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeStillRings as StillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeStilt as Stilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeTrampoline as Trampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeWoodenDummy as WoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { assertDetailReach } from "../test/archetypes/assertDetailReach";
import { drawnPoints } from "../test/archetypes/drawnPoints";

const ONE_OF_EACH: readonly (readonly [
  name: string, create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration, part: string, limit: number,
])[] = [
  ["balance beam", (options) => BalanceBeam.create({ ...GYM_INPUTS.balanceBeam, ...options }, 1), "beam", 0.003],
  ["balancing pole", (options) => BalancePole.create({ ...GYM_INPUTS.balancePole, ...options }, 1), "pole", 0.001],
  ["boxing glove", (options) => BoxingGlove.create({ ...GYM_INPUTS.boxing, ...options }, 1), "cuff", 0.003],
  ["climbing rope", (options) => ClimbingRope.create({ ...GYM_INPUTS.climbingRope, ...options }, 1), "rope", 0.001],
  ["yoga mat", (options) => ExerciseMat.create({ kind: "yoga", ...options }, 1), "mat", 0.001],
  ["heavy bag", (options) => HeavyBag.create({ ...GYM_INPUTS.heavyBag, ...options }, 1), "bag", 0.003],
  ["parallel bars", (options) => ParallelBars.create({ ...GYM_INPUTS.parallel.parallelBars, ...options }, 1), "girder-left", 0.001],
  ["pull-up bar", (options) => PullUpBar.create({ ...GYM_INPUTS.pullUpBar.gym, ...options }, 1), "bar", 0.001],
  ["boxing ring", (options) => Ring.create({ ...GYM_INPUTS.ring, ...options }, 1), "platform", 0.001],
  ["rowing machine", (options) => RowingMachine.create({ ...GYM_INPUTS.rower, ...options }, 1), "fan", 0.004],
  ["push sled", (options) => Sled.create({ ...GYM_INPUTS.sled, ...options }, 1), "base", 0.001],
  ["springboard", (options) => Springboard.create({ ...GYM_INPUTS.springboard, ...options }, 1), "board", 0.003],
  ["still rings", (options) => StillRings.create({ ...GYM_INPUTS.rings, ...options }, 1), "beam", 0.001],
  ["stilt", (options) => Stilt.create({ ...GYM_INPUTS.stilt, ...options }, 1), "platform", 0.001],
  ["trampoline", (options) => Trampoline.create({ ...GYM_INPUTS.trampoline, ...options }, 1), "bed", 0.001],
  ["wooden dummy", (options) => WoodenDummy.create({ ...GYM_INPUTS.woodenDummy, ...options }, 1), "trunk", 0.002],
];

describe("high detail of the training apparatus", (): void => {
  for (const [name, create, part, limit] of ONE_OF_EACH)
    test(name, (): void => assertDetailReach(create, part, limit));

  test("a saddle is broad behind and narrow at its nose", (): void => {
    const create = (options: AutoMovieArchetypeDetail.IOptions) =>
      ExerciseBike.create({ ...GYM_INPUTS.bike, ...options }, 1);
    assertDetailReach(create, "saddle", 0.001);
    const saddle = drawnPoints(create({ detail: "high" }))("saddle");
    const nose = Math.max(...saddle.map(({ z }) => z));
    const half = GYM_INPUTS.bike.saddleWidth / 2;
    const width = (points: typeof saddle): number => Math.max(...points.map(({ x }) => Math.abs(x)));
    assert.ok(width(saddle.filter(({ z }) => z > nose - 0.03 * GYM_INPUTS.bike.saddleDepth)) < 0.4 * half);
    assert.ok(Math.abs(width(saddle) - half) < 0.001);
  });
});
