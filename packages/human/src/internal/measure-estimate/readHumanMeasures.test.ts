import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SHOULDER_DATUM_FORWARD } from "../arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD";
import { HUMAN_BODY_RELATIONS } from "../body-anatomy/body-anatomy/HUMAN_BODY_RELATIONS";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { estimateHumanMeasures } from "./estimateHumanMeasures";
import { readHumanMeasures } from "./readHumanMeasures";

test.each(["averageWoman", "largeMan"] as const)(
  "acrossBackShoulderWidth sets biacromialBreadth to match the shoulder-to-cervicale triangle chord on %s",
  (name): void => {
    const person = HUMAN_TEST_PEOPLE[name].params;
    const { acrossBackShoulderWidth: _dropBack, biacromialBreadth: _dropBones, ...anatomy } = person.body.anatomy;
    const sex = anatomy.sex ?? "female";
    const sexIndex: 0 | 1 = sex === "female" ? 0 : 1;
    const baseKnown = readHumanMeasures({ ...person, body: { ...person.body, anatomy } });
    const baseEst = estimateHumanMeasures(baseKnown, sex);
    const dz0: number =
      (HUMAN_SHOULDER_DATUM_FORWARD - HUMAN_BODY_RELATIONS.cervicaleForward.value[sexIndex]) * baseEst.stature.value;
    const usualChord: number = 2 * AutoMovieGeometryMath.hypot(
      baseEst.biacromialBreadth.value / 2,
      AutoMovieGeometryMath.hypot(baseEst.cervicaleHeight.value - baseEst.acromialHeight.value, dz0),
    );
    for (const asked of [usualChord - 20, usualChord, usualChord + 20]) {
      const known = readHumanMeasures({
        ...person,
        body: { ...person.body, anatomy: { ...anatomy, acrossBackShoulderWidth: asked } },
      });
      assert.ok(known.biacromialBreadth !== undefined && known.biacromialBreadth > 0);
      const est = estimateHumanMeasures(known, sex);
      const dz: number =
        (HUMAN_SHOULDER_DATUM_FORWARD - HUMAN_BODY_RELATIONS.cervicaleForward.value[sexIndex]) * est.stature.value;
      const chord: number = 2 * AutoMovieGeometryMath.hypot(
        est.biacromialBreadth.value / 2,
        AutoMovieGeometryMath.hypot(est.cervicaleHeight.value - est.acromialHeight.value, dz),
      );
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
