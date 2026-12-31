import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeBattleRope } from "../../models/gym/AutoMovieArchetypeBattleRope";
import { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeCurlBar } from "../../models/gym/AutoMovieArchetypeCurlBar";
import { AutoMovieArchetypeExerciseBall } from "../../models/gym/AutoMovieArchetypeExerciseBall";
import { AutoMovieArchetypeFloorSlider } from "../../models/gym/AutoMovieArchetypeFloorSlider";
import { AutoMovieArchetypeFoamRoller } from "../../models/gym/AutoMovieArchetypeFoamRoller";
import { AutoMovieArchetypeLandmine } from "../../models/gym/AutoMovieArchetypeLandmine";
import { AutoMovieArchetypeLegPress } from "../../models/gym/AutoMovieArchetypeLegPress";
import { AutoMovieArchetypeLeverMachine } from "../../models/gym/AutoMovieArchetypeLeverMachine";
import { AutoMovieArchetypeWeightPlate } from "../../models/gym/AutoMovieArchetypeWeightPlate";
import { assertDetailReach } from "../test/archetypes/assertDetailReach";
import { drawnPoints } from "../test/archetypes/drawnPoints";

const ONE_OF_EACH: readonly (readonly [
  name: string, create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration, part: string, limit: number,
])[] = [
  ["battle rope", (options) => AutoMovieArchetypeBattleRope.create({ ...GYM_INPUTS.battleRope, ...options }), "handle-left", 0.001],
  ["cable machine", (options) => AutoMovieArchetypeCableMachine.create({ ...GYM_INPUTS.cableMachine.pulldown, ...options }), "stack-lifted", 0.001],
  ["curl bar", (options) => AutoMovieArchetypeCurlBar.create({ ...GYM_INPUTS.curlBar, ...options }), "middle", 0.001],
  ["inflated ball", (options) => AutoMovieArchetypeExerciseBall.create({ ...GYM_INPUTS.exerciseBall.stability, ...options }), "ball", 0.004],
  ["medicine ball", (options) => AutoMovieArchetypeExerciseBall.create({ ...GYM_INPUTS.exerciseBall.medicine, ...options }), "ball", 0.004],
  ["floor slider", (options) => AutoMovieArchetypeFloorSlider.create({ ...GYM_INPUTS.floorSlider, ...options }), "pad", 0.002],
  ["bored roller", (options) => AutoMovieArchetypeFoamRoller.create({ ...GYM_INPUTS.foamRoller.bored, ...options }), "roller", 0.002],
  ["landmine", (options) => AutoMovieArchetypeLandmine.create({ ...GYM_INPUTS.landmine, ...options }), "plate", 0.001],
  ["leg press", (options) => AutoMovieArchetypeLegPress.create({ ...GYM_INPUTS.legPress, ...options }), "foot-plate", 0.003],
  ["lever machine", (options) => AutoMovieArchetypeLeverMachine.create({ ...GYM_INPUTS.leverMachine.extension, ...options }), "seat", 0.001],
  ["weight plate", (options) => AutoMovieArchetypeWeightPlate.create({ ...GYM_INPUTS.weightPlate, ...options }), "disc", 0.004],
];

describe("high detail of the strength equipment", (): void => {
  for (const [name, create, part, limit] of ONE_OF_EACH)
    test(name, (): void => assertDetailReach(create, part, limit));

  test("a stack shows its lifted and its resting plates of 5 kg one by one", (): void => {
    const { stackMass, selected } = GYM_INPUTS.cableMachine.pulldown;
    const drawn = drawnPoints(AutoMovieArchetypeCableMachine.create({ ...GYM_INPUTS.cableMachine.pulldown, detail: "high" }));
    for (const [part, mass] of [["stack-lifted", selected], ["stack-resting", stackMass - selected]] as const) {
      const heights = [...new Set(drawn(part).map(({ y }) => y))].sort((left, right) => left - right);
      const count = Math.round(mass / 5);
      // The way between two plates is 8 % of a plate.
      const gap = 0.08 * (heights.at(-1)! - heights[0]!) / (count + 0.08 * (count - 1));
      const gaps = heights.filter((height, index) => index > 0 && Math.abs(height - heights[index - 1]! - gap) < 1e-6);
      assert.equal(gaps.length, count - 1, part);
    }
  });

  test("a solid roller has seven channels of a twentieth of its radius", (): void => {
    const radius = GYM_INPUTS.foamRoller.solid.diameter / 2;
    const create = (options: AutoMovieArchetypeDetail.IOptions) =>
      AutoMovieArchetypeFoamRoller.create({ ...GYM_INPUTS.foamRoller.solid, ...options });
    assertDetailReach(create, "roller", 0.002);
    const floors = drawnPoints(create({ detail: "high" }))("roller")
      .filter(({ y, z }) => Math.abs(Math.hypot(y - radius, z) / radius - 0.95) < 1e-3)
      .map(({ x }) => Math.round(1e5 * x));
    // The floor of each channel has two edges.
    assert.equal(new Set(floors).size, 14);
  });
});
