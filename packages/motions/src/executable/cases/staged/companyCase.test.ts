import {
  AutoMovieArchetypeBicycle,
  AutoMovieArchetypeCar,
  AutoMovieArchetypeClimbingRope,
  AutoMovieArchetypeDoubleScull,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypePlyoBox,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { AutoMovieMotionKneel } from "../../../templates/locomotion/floor/AutoMovieMotionKneel";
import { knelt } from "./knelt";
import { kneelCases } from "./kneelCases";
import { apparatusCases } from "./apparatusCases";
import { besideVehicleCases } from "./besideVehicleCases";
import { ridingCases } from "./ridingCases";
import { vehicleCases } from "./vehicleCases";

test.each(["one", "both", "sitBack"] as const)("a continuation prepares only its own kneel, %s", (way) => {
  const reference = kneelCases().find((one) => one.name === "kneel-" + way);
  assert.ok(reference);
  const kneels = vi.spyOn(AutoMovieMotionKneel, "kneel");
  const crouches = vi.spyOn(AutoMovieMotionKneel, "crouch");
  try {
    const continued = knelt("continues", way, { seconds: 1, does: () => [] });
    assert.deepEqual([kneels.mock.calls.length, crouches.mock.calls.length], [1, 0]);
    assert.equal(kneels.mock.calls[0]![0].on, way === "sitBack" ? "heels" : way);
    withStageCompiler.fresh(() => {
      const before = reference.stage("f-average");
      const after = continued.stage("f-average");
      assert.equal(after.seconds, before.seconds! + 1);
      assert.deepEqual(after.statements, before.statements);
      assert.deepEqual(after.bodies, before.bodies);
    });
  } finally {
    crouches.mockRestore();
    kneels.mockRestore();
  }
});

/** Count actual entity requests, including requests served by the compiler cache. */
class PlacementCompiler extends AutoMovieCompiler {
  public readonly placed: { readonly id: unknown }[] = [];

  public override get model() {
    const model = super.model;
    const product = new Proxy(model.product, {
      apply: (read, receiver, args: unknown[]) => {
        const [declaration, request] = args;
        if (request && typeof request === "object" && "type" in request && request.type === "entity" &&
          declaration && typeof declaration === "object" && "id" in declaration)
          this.placed.push(declaration);
        return Reflect.apply(read, receiver, args);
      },
    });
    return new Proxy(model, {
      get: (target, key, receiver) => key === "product" ? product : Reflect.get(target, key, receiver),
    });
  }
}

test.each([
  ["rope-swing-and-land", apparatusCases, ["rope"], AutoMovieArchetypeClimbingRope],
  ["rope-swing-and-land", apparatusCases, ["platform"], AutoMovieArchetypePlyoBox],
  ["rowing-double-scull", apparatusCases, ["boat"], AutoMovieArchetypeDoubleScull],
  ["beside-bicycle-wheeled", besideVehicleCases, ["bicycle"], AutoMovieArchetypeBicycle],
  ["riding-horse-trot", ridingCases, ["horse"], AutoMovieArchetypeHorse],
  ["vehicle-towed", vehicleCases, ["tug", "towed"], AutoMovieArchetypeCar],
] as const)("%s reads each placed model once for its body and its way", (name, cases, ids, maker): void => {
  const compiler = new PlacementCompiler();
  const builds = vi.spyOn(maker, "part");
  try {
    const row = cases().find((candidate) => candidate.name === name);
    assert.ok(row);
    const stage = withStageCompiler(compiler, () => row.stage("f-average"));
    assert.equal(builds.mock.calls.length, ids.length, name);
    const parts = new Set<unknown>();
    for (const id of ids) {
      const model = stage.declarations?.find((one) => one.id === id);
      assert.ok(model?.type === "part-model");
      assert.ok(builds.mock.results.some((item) => item.type === "return" && item.value === model.root.part));
      parts.add(model.root.part);
      const placed = compiler.placed.filter((one) => one.id === id);
      assert.equal(placed.length, 1, id);
      assert.equal(placed[0], model);
      const matching = stage.bodies.filter((body) => body.id === id);
      assert.equal(matching.length, 1);
      assert.deepEqual(matching[0]!.rig, { type: "reference", target: "part-model", id });
    }
    assert.equal(parts.size, ids.length);
    assert.ok(stage.statements.length > 0);
  } finally {
    builds.mockRestore();
    compiler.close();
  }
});
