import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBalancePole } from "../../templates/gym/AutoMovieArchetypeBalancePole";
import { AutoMovieArchetypeBoxingGlove } from "../../templates/gym/AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypeClimbingRope } from "../../templates/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeExerciseBike } from "../../templates/gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeExerciseMat } from "../../templates/gym/AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeHeavyBag } from "../../templates/gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeParallelBars } from "../../templates/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePullUpBar } from "../../templates/gym/AutoMovieArchetypePullUpBar";
import { AutoMovieArchetypeRing } from "../../templates/gym/AutoMovieArchetypeRing";
import { AutoMovieArchetypeRowingMachine } from "../../templates/gym/AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSled } from "../../templates/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeStilt } from "../../templates/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeTrampoline } from "../../templates/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeWoodenDummy } from "../../templates/gym/AutoMovieArchetypeWoodenDummy";
import { assertDetailReach } from "../test/archetypes/assertDetailReach";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

type DetailOptions = Pick<IAutoMoviePartUse, "detail">;

const makeUse = (
  part: IAutoMoviePart,
  options: DetailOptions,
): IAutoMoviePartUse => AutoMovieArchetypePart.use(part, { ...options, seed: 1 });

const ONE_OF_EACH: readonly (readonly [
  name: string,
  make: (options: DetailOptions) => IAutoMoviePartUse | IAutoMovieModelDeclaration,
  part: string,
  limit: number,
])[] = [
  ["balance beam", (options) => AutoMovieArchetypeBalanceBeam.create({ ...GYM_INPUTS.balanceBeam, ...options }, 1), "beam", 0.003],
  ["balancing pole", (options) => makeUse(AutoMovieArchetypeBalancePole.part({ ...GYM_INPUTS.balancePole }), options), "pole", 0.001],
  ["boxing glove", (options) => makeUse(AutoMovieArchetypeBoxingGlove.part({ ...GYM_INPUTS.boxing }), options), "cuff", 0.003],
  ["climbing rope", (options) => makeUse(AutoMovieArchetypeClimbingRope.part({ ...GYM_INPUTS.climbingRope }), options), "rope", 0.001],
  ["yoga mat", (options) => makeUse(AutoMovieArchetypeExerciseMat.part({ kind: "yoga" }), options), "mat", 0.001],
  ["heavy bag", (options) => makeUse(AutoMovieArchetypeHeavyBag.part({ ...GYM_INPUTS.heavyBag }), options), "bag", 0.003],
  ["parallel bars", (options) => makeUse(AutoMovieArchetypeParallelBars.part({ ...GYM_INPUTS.parallel.parallelBars }), options), "girder-left", 0.001],
  ["pull-up bar", (options) => makeUse(AutoMovieArchetypePullUpBar.part({ ...GYM_INPUTS.pullUpBar.gym }), options), "bar", 0.001],
  ["boxing ring", (options) => makeUse(AutoMovieArchetypeRing.part({ ...GYM_INPUTS.ring }), options), "platform", 0.001],
  ["rowing machine", (options) => makeUse(AutoMovieArchetypeRowingMachine.part({ ...GYM_INPUTS.rower }), options), "fan", 0.004],
  ["push sled", (options) => makeUse(AutoMovieArchetypeSled.part({ ...GYM_INPUTS.sled }), options), "base", 0.001],
  ["springboard", (options) => AutoMovieArchetypeSpringboard.create({ ...GYM_INPUTS.springboard, ...options }, 1), "board", 0.003],
  ["still rings", (options) => AutoMovieArchetypeStillRings.create({ ...GYM_INPUTS.rings, ...options }, 1), "beam", 0.001],
  ["stilt", (options) => makeUse(AutoMovieArchetypeStilt.part({ ...GYM_INPUTS.stilt }), options), "platform", 0.001],
  ["trampoline", (options) => makeUse(AutoMovieArchetypeTrampoline.part({ ...GYM_INPUTS.trampoline }), options), "bed", 0.001],
  ["wooden dummy", (options) => makeUse(AutoMovieArchetypeWoodenDummy.part({ ...GYM_INPUTS.woodenDummy }), options), "trunk", 0.002],
];

describe("high detail of the training apparatus", (): void => {
  for (const [name, make, part, limit] of ONE_OF_EACH)
    test(name, (): void => assertDetailReach(make, part, limit));

  test("a saddle is broad behind and narrow at its nose", (): void => {
    const make = (options: DetailOptions): IAutoMoviePartUse =>
      makeUse(AutoMovieArchetypeExerciseBike.part({ ...GYM_INPUTS.bike }), options);
    assertDetailReach(make, "saddle", 0.001);
    const saddle = assertDetailSelection(make, "saddle", []).after("saddle");
    const nose = Math.max(...saddle.map(({ z }) => z));
    const half = GYM_INPUTS.bike.saddleWidth / 2;
    const width = (points: typeof saddle): number => Math.max(...points.map(({ x }) => Math.abs(x)));
    assert.ok(width(saddle.filter(({ z }) => z > nose - 0.03 * GYM_INPUTS.bike.saddleDepth)) < 0.4 * half);
    assert.ok(Math.abs(width(saddle) - half) < 0.001);
  });
});
