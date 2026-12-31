import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieScene,
  IAutoMovieScenePopulation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { projectPopulations } from "./projectPopulations";

/** Bind the crowds of a scene in a project that declares the named models at its root. */
function bind(
  populations: readonly IAutoMovieScenePopulation[] | undefined,
  declared: readonly string[],
): projectPopulations.IResult & { asked: readonly string[] } {
  const asked: string[] = [];
  const context = {
    member: (target: string, id: string, scope: readonly unknown[] = []) => {
      asked.push(id);
      return target === "model" && scope.length === 0 && declared.includes(id) ? {} : undefined;
    },
  } as unknown as IAutoMovieCompilerQueryContext;
  const stage = {
    field: () => (populations === undefined ? undefined : { value: populations }),
  } as unknown as IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene>;
  return { ...projectPopulations(context, { target: "scene", id: "square" }, stage), asked };
}

function crowd(models: Readonly<Record<string, string>>, repeated: readonly (readonly [string, string])[] = []): IAutoMovieScenePopulation {
  return {
    design: {
      id: "crowd", model: "guest", count: 2, seed: 1, anchor: { x: 0, y: 0, z: 0 }, facingDeg: 0,
      layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 1, z: 1 } },
      lod: [{ tier: "near", minimumPixels: 20, deadband: 0, model: "guest" }, { tier: "far", minimumPixels: 0, deadband: 0, model: "card" }],
      prototypes: [{ id: "tall", model: "tall", weight: 1 }],
    },
    models: [...Object.entries(models), ...repeated].map(([id, source]) => ({
      id, source: { type: "reference", target: "model", id: source },
    })),
  } as unknown as IAutoMovieScenePopulation;
}

describe("projectPopulations", (): void => {
  test("finds the declaration behind each model id, by the first row of an id", (): void => {
    const { populations, errors } = bind(
      [crowd({ guest: "walker", card: "sprite", tall: "giant" }, [["guest", "giant"]])], ["walker", "sprite", "giant"]);
    assert.deepEqual(errors, []);
    assert.deepEqual([...populations[0]!.models].map(([id, found]) => [id, found.target, found.id]), [
      ["guest", "model", "walker"], ["card", "model", "sprite"], ["tall", "model", "giant"],
    ]);
  });

  test("tells an id without a declaration and one without a row, once each", (): void => {
    const { populations, errors } = bind([crowd({ guest: "walker" }), crowd({ guest: "walker", card: "lost" })], ["walker"]);
    assert.deepEqual(errors.map(({ segments, value }) => [segments, value]), [
      [["scene", "populations", 0, "models"], "card"],
      [["scene", "populations", 0, "models"], "tall"],
      [["scene", "populations", 1, "models", 1, "source"], "lost"],
      [["scene", "populations", 1, "models"], "tall"],
    ]);
    // The crowds stay with the models that they have.
    assert.deepEqual(populations.map(({ models }) => [...models.keys()]), [["guest"], ["guest"]]);
  });

  test("asks for nothing in a scene without crowds", (): void => {
    for (const none of [undefined, []])
      assert.deepEqual(bind(none, ["walker"]), { populations: [], errors: [], asked: [] });
  });
});
