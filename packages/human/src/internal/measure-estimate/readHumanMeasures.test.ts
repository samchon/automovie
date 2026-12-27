import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanAcromionForward } from "../arm/shoulder-datum/humanAcromionForward";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { estimateHumanMeasures } from "./estimateHumanMeasures";
import { prepareHumanMeasureSystem } from "./prepareHumanMeasureSystem";
import { readHumanMeasures } from "./readHumanMeasures";

test.each(["averageWoman", "largeMan"] as const)(
  "acrossBackShoulderWidth sets biacromialBreadth to match the shoulder-to-cervicale triangle chord on %s",
  (name): void => {
    const person = HUMAN_TEST_PEOPLE[name].params;
    const { acrossBackShoulderWidth: _dropBack, biacromialBreadth: _dropBones, ...anatomy } = person.body.anatomy;
    const sex = anatomy.sex ?? "female";
    /** The way from one shoulder point over cervicale to the other, wherever cervicale stands. */
    const chordOf = (est: ReturnType<typeof estimateHumanMeasures>): number => {
      const biacromialBreadth: number = est.biacromialBreadth.value;
      return 2 * AutoMovieGeometryMath.hypot(biacromialBreadth / 2, AutoMovieGeometryMath.hypot(
        est.cervicaleHeight.value - est.acromialHeight.value, humanAcromionForward({ cervicaleForward: -50, biacromialBreadth }) + 50));
    };
    const usualChord: number = chordOf(estimateHumanMeasures(readHumanMeasures({ ...person, body: { ...person.body, anatomy } }), sex));
    for (const asked of [usualChord - 20, usualChord, usualChord + 20]) {
      const known = readHumanMeasures({
        ...person,
        body: { ...person.body, anatomy: { ...anatomy, acrossBackShoulderWidth: asked } },
      });
      assert.ok(known.biacromialBreadth !== undefined && known.biacromialBreadth > 0);
      const chord: number = chordOf(estimateHumanMeasures(known, sex));
      assert.ok(nclose(chord, asked, 1e-4), `${name}: asked ${asked}, got chord ${chord}`);
    }
    // Stated biacromialBreadth always retains precedence over acrossBackShoulderWidth.
    const pinned = readHumanMeasures({
      ...person,
      body: { ...person.body, anatomy: { ...anatomy, biacromialBreadth: 380, acrossBackShoulderWidth: 450 } },
    });
    assert.equal(pinned.biacromialBreadth, 380);
  },
);

test("impossible acrossBackShoulderWidth records a measured finding and preserves the conditional estimate", (): void => {
  const person = HUMAN_TEST_PEOPLE.averageWoman.params;
  const { acrossBackShoulderWidth: _dropBack, biacromialBreadth: _dropBones, ...anatomy } = person.body.anatomy;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  // With cervicaleHeight 1500 mm and acromialHeight 1350 mm, vertical delta is 150 mm,
  // so every shoulder-to-cervicale-to-shoulder chord is at least 300 mm (> 250 mm asked).
  const known = readHumanMeasures(
    {
      ...person,
      body: {
        ...person.body,
        anatomy: {
          ...anatomy,
          cervicaleHeight: 1500,
          acromialHeight: 1350,
          acrossBackShoulderWidth: 250,
        },
      },
    },
    { notes },
  );
  assert.equal(known.biacromialBreadth, undefined);
  assert.equal(notes.length, 1);
  assert.equal(notes[0]!.contract, "acrossBackShoulderWidth");
  assert.ok(notes[0]!.detail.includes("250.0"), notes[0]!.detail);
  const est = estimateHumanMeasures(known, "female");
  assert.ok(est.biacromialBreadth.value > 250 && est.biacromialBreadth.deviation > 0);
});


test.each(["female", "male"] as const)("the forward and inverse shoulder chords use the same growth law for %s", (sex): void => {
  for (const [stature, ageYears, biacromialBreadth] of [[1000, 8, 232], [1750, 30, 390]] as const) {
    const expected = estimateHumanMeasures({ stature, biacromialBreadth }, sex, ageYears);
    const cervicaleHeight: number = expected.cervicaleHeight.value;
    const acromialHeight: number = expected.acromialHeight.value;
    const forward: number = humanAcromionForward({ cervicaleForward: 0, biacromialBreadth });
    const up: number = cervicaleHeight - acromialHeight;
    const acrossBackShoulderWidth: number = Math.sqrt(biacromialBreadth * biacromialBreadth + 4 * (up * up + forward * forward));
    for (const fixed of [{}, { cervicaleHeight }, { acromialHeight }, { cervicaleHeight, acromialHeight }]) {
      const anatomy = { sex, stature, ...fixed, acrossBackShoulderWidth };
      const prepare = prepareHumanMeasureSystem();
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      let systems: number = 0;
      let solves: number = 0;
      const known = readHumanMeasures({ body: { anatomy, ageYears } }, {
        notes,
        system(population, sites) {
          ++systems;
          const solve = prepare(population, sites);
          return (right) => {
            ++solves;
            return solve(right);
          };
        },
      });
      assert.deepEqual(notes, []);
      assert.ok(nclose(known.biacromialBreadth!, biacromialBreadth, 1e-4));
      const recovered = estimateHumanMeasures(known, sex, ageYears, prepare);
      assert.ok(nclose(recovered.cervicaleHeight.value, cervicaleHeight, 1e-4));
      assert.ok(nclose(recovered.acromialHeight.value, acromialHeight, 1e-4));
      const needsEstimate: boolean = !("cervicaleHeight" in fixed && "acromialHeight" in fixed);
      assert.equal(systems, needsEstimate ? 1 : 0);
      assert.equal(solves, needsEstimate ? 2 : 0);
    }
  }
});
