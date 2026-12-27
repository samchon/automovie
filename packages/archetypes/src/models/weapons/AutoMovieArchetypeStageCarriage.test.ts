import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeStageCarriage } from "./AutoMovieArchetypeStageCarriage";

test("allocates only the actual remaining load", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("stage-carriage", root)));

  const stockWheel = AutoMovieArchetypeStageCarriage.wheel({
    radius: 0.6,
    boreRadius: 0.04,
    width: 0.09,
    kg: 40,
  });
  const heavyWheel = AutoMovieArchetypeStageCarriage.wheel({
    radius: 0.6,
    boreRadius: 0.04,
    width: 0.09,
    kg: 65,
  });
  const displayPlaque = A.leaf({
    element: {
      shape: { type: "box", width: 0.16, height: 0.08, depth: 0.01 },
      material: "brass",
      weight: { type: "drawing" },
    },
    ports: {
      base: {
        frame: { xyz: [0, -0.04, 0], xyzw: [0, 0, 0, 1] },
        accepts: "base",
      },
    },
  });

  const makeCarriage = (
    options: Pick<
      AutoMovieArchetypeStageCarriage.ICarriageParams,
      "leftWheel" | "rightWheel" | "totalKg" | "displayTrim"
    >,
  ): IAutoMoviePartUse =>
    A.use(
      AutoMovieArchetypeStageCarriage.create({
        track: 1.4,
        chassisWidth: 0.32,
        chassisHeight: 0.24,
        chassisLength: 1.8,
        cradleHeight: 0.2,
        cradleLength: 0.9,
        cradleKg: 50,
        elevationRange: [-6, 14],
        wheelRadius: 0.6,
        wheelWidth: 0.09,
        leftWheel: options.leftWheel,
        rightWheel: options.rightWheel,
        displayTrim: options.displayTrim,
        totalKg: options.totalKg,
      }),
    );

  try {
    const balanced = makeCarriage({
      leftWheel: stockWheel,
      rightWheel: stockWheel,
      totalKg: 200,
    });
    requireArchetypeFixture(session.add(A.model("stage-carriage", balanced)));
    assert.equal(changes(balanced), false);

    // Replacing one wheel, adding a display-only plaque (weight: "drawing"),
    // omitting the fixed budget, and oversubscribing totalKg (100 kg < 50 + 65 + 40 kg)
    // each form distinct registered roots for compiler evaluation.
    for (const next of [
      () =>
        makeCarriage({
          leftWheel: heavyWheel,
          rightWheel: stockWheel,
          totalKg: 200,
        }),
      () =>
        makeCarriage({
          leftWheel: heavyWheel,
          rightWheel: stockWheel,
          displayTrim: displayPlaque,
          totalKg: 200,
        }),
      () =>
        makeCarriage({
          leftWheel: heavyWheel,
          rightWheel: stockWheel,
          totalKg: 100,
        }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});

// Open until AC21/AC22/AC24 aggregate residual mass, reject oversubscribed budgets and verify rolling bands.
test.todo("shifts center of mass when replacing one wheel, keeps displayTrim weightless and rejects negative residual");
