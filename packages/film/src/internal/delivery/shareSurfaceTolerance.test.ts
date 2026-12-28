import type { IAutoMovieCompilerFilm, IAutoMovieExportOptions } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";

describe("shareSurfaceTolerance", (): void => {
  const { shareSurfaceTolerance } = AutoMovieFilmOperations.transport();
  const levers: IAutoMovieCompilerFilm.IDeliveryLevers = { translation: 2, rotation: 4, scale: 0, weights: 0 };

  function budget(
    metric: IAutoMovieExportOptions.IBudget["metric"],
    maximum: number,
    feature: IAutoMovieExportOptions.IBudget["feature"] = "animation",
  ): IAutoMovieExportOptions.IBudget {
    return { feature, metric, maximum, coverage: "sampled" };
  }

  test("spends the whole bound on the channels that move the surface", (): void => {
    assert.deepEqual(shareSurfaceTolerance({ budgets: [], surfaceTolerance: 0.5 }, levers), [
      budget("position-m", 0.125),
      budget("angle-rad", 0.0625),
    ]);
    const all = shareSurfaceTolerance(
      { budgets: [], surfaceTolerance: 0.5 },
      { translation: 1, rotation: 2, scale: 4, weights: 8 },
    );
    assert.deepEqual(all, [
      budget("position-m", 0.125),
      budget("angle-rad", 0.0625),
      budget("scale", 0.03125),
      budget("weight", 0.015625),
    ]);
  });

  test("keeps a stated animation budget, and the others keep their part", (): void => {
    const stated: IAutoMovieExportOptions.IBudget = budget("angle-rad", 1);
    assert.deepEqual(
      shareSurfaceTolerance({ budgets: [stated], surfaceTolerance: 0.5 }, levers),
      [stated, budget("position-m", 0.125)],
    );
    // A budget of another feature says nothing about the channels.
    const other: IAutoMovieExportOptions.IBudget = budget("position-m", 1, "geometry");
    assert.deepEqual(
      shareSurfaceTolerance({ budgets: [other], surfaceTolerance: 0.5 }, levers),
      [other, budget("position-m", 0.125), budget("angle-rad", 0.0625)],
    );
  });

  test("adds nothing without a bound or without a moving channel", (): void => {
    assert.deepEqual(shareSurfaceTolerance({ budgets: [] }, levers), []);
    assert.deepEqual(shareSurfaceTolerance({ budgets: [], surfaceTolerance: 0 }, levers), []);
    assert.deepEqual(
      shareSurfaceTolerance(
        { budgets: [], surfaceTolerance: 0.5 },
        { translation: 0, rotation: 0, scale: 0, weights: 0 },
      ),
      [],
    );
  });
});
