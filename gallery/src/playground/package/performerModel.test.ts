import type { IAutoMovieHumanInput, IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import { PlaygroundPerformance } from "./PlaygroundPerformance";
import { performerModel } from "./performerModel";

const DOG: IAutoMovieModelDeclaration = ArchetypeRegistry.declare("createDog", { id: "stray", mass: 22 }, 7);

describe("performerModel", (): void => {
  test("takes a person of the stock by name, and any declared model as it is, under the performer's id", (): void => {
    const stock: IAutoMovieHumanInput = performerModel.person("m1", "ana");
    assert.equal(stock.id, "ana");
    const visitor: IAutoMovieHumanInput = { ...stock, id: "visitor", massKg: 90 };
    assert.deepEqual(performerModel(visitor, "ben"), { ...visitor, id: "ben" });
    assert.deepEqual(performerModel(DOG, "rex"), { ...DOG, id: "rex" });
    assert.equal(performerModel.bodyName("m1"), "m1");
    assert.equal(performerModel.bodyName(visitor), "visitor");
  });

  test("tells a person from any other model, and an unknown name from both", (): void => {
    assert.equal(performerModel("nobody", "ana"), null);
    assert.equal(performerModel("constructor", "ana"), null);
    assert.equal(performerModel.human(DOG, "rex"), null);
    assert.throws((): unknown => performerModel.person(DOG, "rex"), /is no person/);
  });

  test("hands a dog that performs to the engine beside a person, whose performance stays", (): void => {
    const { act, person } = SceneBuild;
    const prepared: ReturnType<typeof PlaygroundPerformance.prepare> = PlaygroundPerformance.prepare({
      version: 3,
      seed: "walkers",
      performers: [
        person("ana", "m1", 0, 0, 0, [act("stand", { hold: 0.5 })]),
        person("rex", DOG, 2, 0, 0, []),
      ],
      mutuals: [],
    });
    assert.ok(prepared.value !== null);
    const [, rex] = prepared.value.source.performers;
    assert.ok(rex?.source.type === "spawn" && rex.source.subject.type === "model");
    assert.equal(rex.source.subject.id, "rex");
    assert.ok(prepared.success || prepared.errors.every(({ path }): boolean => path !== "performers.body"));
    assert.ok(prepared.value.performance.read({ filmSecond: 0 }).success);
  });
});
