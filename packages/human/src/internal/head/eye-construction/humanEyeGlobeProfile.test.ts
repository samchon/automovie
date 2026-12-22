import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import type { IHumanEyeGlobeParams } from "./IHumanEyeGlobeParams";
import type { IHumanEyeGlobeSection } from "./IHumanEyeGlobeSection";
import { humanEyeGlobeProfile } from "./humanEyeGlobeProfile";

function syntheticEyeParams(
  globeDiameterMm: number,
  overrides?: Partial<IHumanEyeGlobeParams>,
): IHumanEyeGlobeParams {
  return {
    globeDiameterMm,
    apexRecessionMm: 0,
    equatorRecessionMm: 0,
    posteriorRecessionMm: 0,
    limbalWidthMm: 3,
    visibleCapAdvanceMm: 0,
    capBlendMm: 4,
    ...overrides,
  };
}

describe("humanEyeGlobeProfile", () => {
  test("rejects nonfinite or folded orbital shells", (): void => {
    for (const change of [
      { globeDiameterMm: Infinity },
      { capBlendMm: Infinity },
      { equatorRecessionMm: NaN },
      { visibleCapAdvanceMm: Infinity },
      { apexRecessionMm: 40 },
    ]) assert.throws((): void => { humanEyeGlobeProfile(syntheticEyeParams(24, change)); });
  });

  test("scales equatorial reach and anterior chamber depth proportionally to injected diameter", () => {
    const derived: IAutoMovieHumanEyeGlobe.IDerived = humanEyeGlobeDerive();
    for (const diameter of [20, 24, 32]) {
      const scale: number = diameter / (2 * humanEyeGlobeDimensions.radial);
      const profile: ReturnType<typeof humanEyeGlobeProfile> =
        humanEyeGlobeProfile(syntheticEyeParams(diameter));

      assert.strictEqual(profile.sections[0]!.upper, 0);
      assert.strictEqual(profile.sections.at(-1)!.upper, 0);
      const maxReach: number = Math.max(
        ...profile.sections.map((s: IHumanEyeGlobeSection): number => s.upper),
      );
      assert.ok(nclose(maxReach, diameter / 2, 1e-12));
      assert.ok(nclose(profile.cornealApexMm, derived.apex * scale, 1e-12));
      assert.ok(
        nclose(
          profile.cornealApexMm - profile.chamberDatumMm,
          humanEyeGlobeDimensions.anteriorChamberDepth * scale,
          1e-12,
        ),
      );
      assert.ok(
        nclose(
          profile.cornealApexMm,
          profile.sections.at(-1)!.station,
          1e-12,
        ),
      );
      // The axis runs from the posterior pole to the corneal apex.
      assert.ok(
        nclose(
          profile.sections.at(-1)!.station - profile.sections[0]!.station,
          humanEyeGlobeDimensions.axialLength * scale,
          1e-9,
        ),
      );
      // Stations increase strictly from the posterior pole to the corneal apex.
      for (let i: number = 1; i < profile.sections.length; ++i) {
        assert.ok(
          profile.sections[i]!.station > profile.sections[i - 1]!.station,
        );
      }
    }
  });

  test("preserves strict station monotonicity and exact apex agreement across limbal coincidences and broad cap blends", () => {
    // At limbalWidthMm = 0.9, sample i = 4 hits radius 6.0 mm (asin(0.5) = pi/6),
    // which coincides with uniform sample i = 4; deduplication must keep stations strictly increasing.
    const coincident: ReturnType<typeof humanEyeGlobeProfile> =
      humanEyeGlobeProfile(
        syntheticEyeParams(24, {
          limbalWidthMm: 0.9,
          visibleCapAdvanceMm: 0.8,
          capBlendMm: 30,
        }),
      );
    for (let i: number = 1; i < coincident.sections.length; ++i) {
      assert.ok(
        coincident.sections[i]!.station > coincident.sections[i - 1]!.station,
      );
    }
    assert.ok(
      nclose(
        coincident.cornealApexMm,
        coincident.sections.at(-1)!.station,
        1e-12,
      ),
    );
  });

  test("refuses non-positive diameters, blend spans, or out-of-range limbal widths", () => {
    assert.ok(
      throwsError(
        () => humanEyeGlobeProfile(syntheticEyeParams(0)),
        "globeDiameterMm",
      ),
    );
    assert.ok(
      throwsError(
        () => humanEyeGlobeProfile(syntheticEyeParams(24, { capBlendMm: 0 })),
        "capBlendMm",
      ),
    );
    for (const limbalWidthMm of [0, 12])
      assert.ok(
        throwsError(
          () => humanEyeGlobeProfile(syntheticEyeParams(24, { limbalWidthMm })),
          "limbalWidthMm",
        ),
      );
  });
});
