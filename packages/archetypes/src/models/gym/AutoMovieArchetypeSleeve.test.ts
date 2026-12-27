import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";

test("distinguishes installed weights and loose plates", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("barbell-sleeve", root)));

  const plate5 = AutoMovieArchetypeSleeve.plate({
    outerDiameter: 0.45,
    boreDiameter: 0.0504,
    thickness: 0.025,
    kg: 5,
  });
  const tightBorePlate = AutoMovieArchetypeSleeve.plate({
    outerDiameter: 0.45,
    boreDiameter: 0.048,
    thickness: 0.025,
    kg: 5,
  });
  const sleeve = (plates: readonly AutoMovieArchetypeSleeve.IPlateInstall[]) =>
    AutoMovieArchetypeSleeve.create({
      length: 0.415,
      diameter: 0.05,
      collarWidth: 0.03,
      kg: 4,
      plates,
    });
  const barbell = (
    leftPlates: readonly AutoMovieArchetypeSleeve.IPlateInstall[],
    rightPlates: readonly AutoMovieArchetypeSleeve.IPlateInstall[],
  ): IAutoMoviePartUse =>
    A.use(
      AutoMovieArchetypeSleeve.bar({
        between: 1.31,
        shaftDiameter: 0.028,
        grip: 0.81,
        hand: 0.1,
        shaftKg: 12,
        leftSleeve: sleeve(leftPlates),
        rightSleeve: sleeve(rightPlates),
      }),
    );

  try {
    // 20 kg empty bar (12 kg shaft + two 4 kg sleeves) plus two fixed 5 kg plates = 30 kg.
    const bothFixed = barbell([{ key: "inner", part: plate5 }], [{ key: "inner", part: plate5 }]);
    requireArchetypeFixture(session.add(A.model("barbell-sleeve", bothFixed)));
    assert.equal(changes(bothFixed), false);

    // Removing one fixed plate (leaving 25 kg on the bar), leaving both sleeves open,
    // staging a loose 5 kg plate as its own part-model, and testing an incompatible bore fit
    // each yield distinct compiler roots.
    for (const next of [
      () => barbell([{ key: "inner", part: plate5 }], []),
      () => barbell([], []),
      () =>
        barbell(
          [{ key: "inner", part: plate5 }, { key: "outer", part: plate5 }],
          [{ key: "inner", part: plate5 }],
        ),
      () => barbell([{ key: "inner", part: tightBorePlate }], []),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }

    // Separate staged loose plate registered beside the bar without duplicating mass on the bar.
    requireArchetypeFixture(session.add(A.model("loose-plate-5kg", A.use(plate5))));
    assert.equal(
      requireArchetypeFixture(session.update(A.model("loose-plate-5kg", A.use(plate5)))),
      false,
    );
  } finally {
    session.close();
  }
});

// Open until AC21/AC22/AC24 weigh installed sleeves, validate bore clearance and release loose plates.
test.todo("weighs 30 kg with two fixed 5 kg plates, 25 kg after removal, and rejects an undersized bore");
