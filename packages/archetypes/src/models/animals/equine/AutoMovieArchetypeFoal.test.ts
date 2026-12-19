import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeFoal } from "./AutoMovieArchetypeFoal";

describe("AutoMovieArchetypeFoal growth and profile", (): void => {
  test("grows the withers and trunk linearly from birth to weaning while the distal limbs start nearer mature length", (): void => {
    const birth = AutoMovieArchetypeFoal.growth(0);
    const weaning = AutoMovieArchetypeFoal.growth(AutoMovieArchetypeFoal.WEANING);
    assert.ok(Math.abs(birth.withers - 0.6) <= 1e-9, `${birth.withers}`);
    assert.ok(Math.abs(weaning.withers - 0.84) <= 1e-9, `${weaning.withers}`);
    assert.ok(birth.distal > birth.withers, "a newborn's distal limbs are relatively longer");
    assert.ok(weaning.distal > weaning.withers - 1e-9);
    assert.ok(birth.trunk < weaning.trunk);
    const half = AutoMovieArchetypeFoal.growth(AutoMovieArchetypeFoal.WEANING / 2);
    assert.ok(
      Math.abs(
        half.withers - (birth.withers + weaning.withers) / 2,
      ) <= 1e-9,
    );
  });

  test("scales the profile's bone fractions by each bone's growth over the withers' growth", (): void => {
    const birth = AutoMovieArchetypeFoal.growth(0);
    const weaning = AutoMovieArchetypeFoal.growth(AutoMovieArchetypeFoal.WEANING);
    const young = AutoMovieArchetypeFoal.profile(1, birth);
    const grown = AutoMovieArchetypeFoal.profile(1, weaning);
    assert.equal(young.archetype, "horse");
    assert.deepEqual(young.figures, { withersHeight: 1 });
    assert.ok(young.body.lengths.fore !== undefined);
    assert.ok(grown.body.lengths.fore !== undefined);
    const youngCannon: number = young.body.lengths.fore![2]!;
    const grownCannon: number = grown.body.lengths.fore![2]!;
    assert.ok(
      Math.abs(
        grownCannon / youngCannon -
          (weaning.distal / weaning.withers) /
            (birth.distal / birth.withers),
      ) <= 1e-9,
      "the distal fraction scales by its growth over the height's",
    );
    assert.ok(
      Math.abs(
        grown.body.lengths.trunk / young.body.lengths.trunk -
          (weaning.trunk / weaning.withers) /
            (birth.trunk / birth.withers),
      ) <= 1e-9,
    );
    assert.ok(AutoMovieArchetypeFoal.profile(1.5, birth).figures?.withersHeight === 1.5);
  });
});
