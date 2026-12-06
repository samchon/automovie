import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { rigEquineArchetype } from "../quadruped-anatomy/rigEquineArchetype";
import { EQUINE_SADDLE_HELD } from "./EQUINE_SADDLE_HELD";
import { EQUINE_SADDLE_LEAD } from "./EQUINE_SADDLE_LEAD";

describe("leadEquineSaddle", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "saddle" }, 33);
  const rig = rigEquineArchetype(horse.dimensions);

  test("holds the lead beside and below the nose", (): void => {
    const lead = horse.affordance("lead");
    assert.ok(AutoMovieEngineVector3.distance(lead.frame.translation, { x: 0.25, y: rig.nose.y - 0.35, z: rig.nose.z - 0.05 }) <= 1e-9);
    assert.ok(lead.kind === "rein");
    assert.equal(lead.aperture, EQUINE_SADDLE_LEAD);
    assert.equal(lead.length, EQUINE_SADDLE_HELD.lead);
  });

  test("runs the lead rope as a part", (): void => {
    assert.ok(horse.parts.some((part: IAutoMovieModelPart): boolean => part.id === "lead"));
  });
});
