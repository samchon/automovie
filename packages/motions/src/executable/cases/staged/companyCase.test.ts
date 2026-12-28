import {
  AutoMovieArchetypeBicycle,
  AutoMovieArchetypeCar,
  AutoMovieArchetypeClimbingRope,
  AutoMovieArchetypeDoubleScull,
  AutoMovieArchetypeHorse,
} from "@automovie/archetypes";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { apparatusCases } from "./apparatusCases";
import { besideVehicleCases } from "./besideVehicleCases";
import { ridingCases } from "./ridingCases";
import { vehicleCases } from "./vehicleCases";

test.each([
  ["rope-swing-and-land", apparatusCases, ["rope"], AutoMovieArchetypeClimbingRope],
  ["rowing-double-scull", apparatusCases, ["boat"], AutoMovieArchetypeDoubleScull],
  ["beside-bicycle-wheeled", besideVehicleCases, ["bicycle"], AutoMovieArchetypeBicycle],
  ["riding-horse-trot", ridingCases, ["horse"], AutoMovieArchetypeHorse],
  ["vehicle-towed", vehicleCases, ["tug", "towed"], AutoMovieArchetypeCar],
] as const)("%s reads each placed model once for its body and its way", (name, cases, ids, maker): void => {
  const builds = vi.spyOn(maker, "part");
  try {
    const row = cases().find((candidate) => candidate.name === name);
    assert.ok(row);
    const stage = withStageCompiler.fresh(() => row.stage("f-average"));
    assert.equal(builds.mock.calls.length, ids.length, name);
    for (const id of ids) {
      assert.ok(stage.declarations?.some((model) => model.id === id));
      assert.equal(stage.bodies.filter((body) => body.id === id).length, 1);
    }
    assert.ok(stage.statements.length > 0);
  } finally {
    builds.mockRestore();
  }
});
