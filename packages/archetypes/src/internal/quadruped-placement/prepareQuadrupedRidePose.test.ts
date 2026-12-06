import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { readQuadrupedJoints } from "../quadruped-anatomy/readQuadrupedJoints";
import { speciesQuadrupedArchetype } from "../quadruped-anatomy/speciesQuadrupedArchetype";
import { prepareQuadrupedRidePose } from "./prepareQuadrupedRidePose";

describe("prepareQuadrupedRidePose", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "saddle" }, 41);
  const species = speciesQuadrupedArchetype(horse);
  const source = readQuadrupedJoints(horse);
  const prepared = prepareQuadrupedRidePose(horse, species, source);
  const neutralGoals = {
    leftFore: { z: source.limbs.leftFore[4]!.z, lift: 0, fold: 0 },
    rightFore: { z: source.limbs.rightFore[4]!.z, lift: 0, fold: 0 },
    leftHind: { z: source.limbs.leftHind[4]!.z, lift: 0, fold: 0 },
    rightHind: { z: source.limbs.rightHind[4]!.z, lift: 0, fold: 0 },
  };

  test("emits a posed archetype matching the neutral seat frame and hindquarters motion", (): void => {
    const posed = prepared.sample(neutralGoals, 0, 0);
    const fastSeat = prepared.frame(neutralGoals, 0, 0, "seat");
    assert.ok(fastSeat !== undefined);
    assert.ok(
      AutoMovieEngineVector3.distance(
        fastSeat.translation,
        posed.affordance("seat").frame.translation,
      ) <= 1e-9,
    );
    const quarters = prepared.quarters(neutralGoals, 0, 0);
    assert.ok(AutoMovieEngineVector3.length(quarters.translation) <= 1e-6);
  });

  test("returns undefined from frame() for unknown contact ids and preserves the neutral model", (): void => {
    assert.equal(prepared.frame(neutralGoals, 0, 0, "noSuchContact"), undefined);
    const liftedGoals = {
      ...neutralGoals,
      leftFore: { z: source.limbs.leftFore[4]!.z + 0.1, lift: 0.08, fold: 25 },
    };
    const lifted = prepared.sample(liftedGoals, 5, 0);
    assert.notEqual(lifted, horse);
    assert.equal(lifted.parts.length, horse.parts.length);
  });
});
