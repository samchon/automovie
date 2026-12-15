import { nclose, throwsError, vclose } from "@automovie/config";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyeGlobe,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanF1 } from "../../../generation/AutoMovieHumanF1";
import type { IHumanConstructionProfile } from "../../../generation/IHumanConstructionProfile";
import { createHumanConstructionProfile } from "../../../generation/createHumanConstructionProfile";
import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import type { IHumanEyeConstructionParams } from "./IHumanEyeConstructionParams";
import type { IHumanEyeGlobeSection } from "./IHumanEyeGlobeSection";
import type { IHumanEyePlacement } from "./IHumanEyePlacement";
import { buildHumanEyeGlobes } from "./buildHumanEyeGlobes";
import { humanEyeGlobeProfile } from "./humanEyeGlobeProfile";
import { readHumanEyeChamberLandmarks } from "./readHumanEyeChamberLandmarks";

const IDENTITY: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

function toVec3(tuple: AutoMovieVector3Tuple): {
  readonly x: number;
  readonly y: number;
  readonly z: number;
} {
  return { x: tuple[0], y: tuple[1], z: tuple[2] };
}

function syntheticEyeParams(
  globeDiameterMm: number,
  overrides?: Partial<IHumanEyeConstructionParams>,
): IHumanEyeConstructionParams {
  return {
    globeDiameterMm,
    apexRecessionMm: 0,
    equatorRecessionMm: 0,
    posteriorRecessionMm: 0,
    limbalWidthMm: 3,
    visibleCapAdvanceMm: 0,
    capBlendMm: 4,
    conjunctivalGapMm: 0.25,
    eyelidPort: {
      referenceCanthalSpanMm: 30,
      rimCentreMm: [0, 0],
      columns: 32,
      rows: 8,
      railScanMm: 0.5,
      hostArches: {
        tipFilletMm: 0.5,
        upper: [
          [-10, 0],
          [0, 4],
          [10, 0],
        ],
        lower: [
          [-10, 0],
          [0, -4],
          [10, 0],
        ],
      },
      pocketArches: {
        tipFilletMm: 0.5,
        upper: [
          [-11, 0],
          [0, 4.5],
          [11, 0],
        ],
        lower: [
          [-11, 0],
          [0, -4.5],
          [11, 0],
        ],
      },
    },
    ...overrides,
  };
}

function syntheticPlacement(
  eyeOrigin: AutoMovieVector3Tuple,
): Pick<IHumanEyePlacement, "frames"> {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = new Map([
    ["head", { origin: [0, 0, 0], axes: IDENTITY }],
    ["eye", { origin: eyeOrigin, axes: IDENTITY }],
  ]);
  return { frames };
}

describe("humanEyeGlobeProfile", () => {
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
      // Stations increase strictly monotonically from posterior pole to corneal apex.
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

  test("builds symmetric bilateral globe lofts and places world chamber landmarks from injected params", () => {
    const params: IHumanEyeConstructionParams = syntheticEyeParams(26, {
      apexRecessionMm: 0.2,
      equatorRecessionMm: 1.0,
      posteriorRecessionMm: 1.2,
      visibleCapAdvanceMm: 0.5,
    });
    const origin: AutoMovieVector3Tuple = [80, 1500, 30];
    const placed: Pick<IHumanEyePlacement, "frames"> =
      syntheticPlacement(origin);

    const globes: IAutoMovieViewPart[] = buildHumanEyeGlobes(placed, params);
    assert.strictEqual(globes.length, 2);
    assert.strictEqual(globes[0]!.name, "eye.globe");
    assert.strictEqual(globes[1]!.name, "eye.globe.mirror");
    assert.ok(
      vclose(
        toVec3(globes[0]!.axis.at(0).origin),
        toVec3([80, 1500, 30]),
        1e-12,
      ),
    );
    assert.ok(
      vclose(
        toVec3(globes[1]!.axis.at(0).origin),
        toVec3([80, 1500, -30]),
        1e-12,
      ),
    );

    const profile: ReturnType<typeof humanEyeGlobeProfile> =
      humanEyeGlobeProfile(params);
    const [apex, lens]: readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ] = readHumanEyeChamberLandmarks(placed, params);
    assert.ok(
      vclose(
        toVec3(apex),
        toVec3([origin[0] + profile.cornealApexMm, origin[1], origin[2]]),
        1e-12,
      ),
    );
    assert.ok(
      vclose(
        toVec3(lens),
        toVec3([origin[0] + profile.chamberDatumMm, origin[1], origin[2]]),
        1e-12,
      ),
    );
    assert.ok(apex[0] > lens[0]);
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
    assert.ok(
      throwsError(
        () =>
          humanEyeGlobeProfile(syntheticEyeParams(24, { limbalWidthMm: 0 })),
        "limbalWidthMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          humanEyeGlobeProfile(syntheticEyeParams(24, { limbalWidthMm: 12 })),
        "limbalWidthMm",
      ),
    );
  });

  test("memoizes globe profiles by value across distinct params objects without leaking mutations, and builds single-side globes bit-identically", (): void => {
    const baseParams: IHumanEyeConstructionParams = syntheticEyeParams(25, {
      apexRecessionMm: 0.15,
      equatorRecessionMm: 0.85,
      posteriorRecessionMm: 1.05,
      visibleCapAdvanceMm: 0.4,
    });
    const cloneWithOtherPort: IHumanEyeConstructionParams = {
      ...baseParams,
      eyelidPort: {
        ...baseParams.eyelidPort,
        columns: 48,
      },
    };
    const first: ReturnType<typeof humanEyeGlobeProfile> =
      humanEyeGlobeProfile(baseParams);
    const second: ReturnType<typeof humanEyeGlobeProfile> =
      humanEyeGlobeProfile(cloneWithOtherPort);
    assert.deepEqual(first, second);

    // Mutating the caller's returned section array must not poison cached entries.
    const savedLength: number = first.sections.length;
    first.sections.pop();
    const third: ReturnType<typeof humanEyeGlobeProfile> =
      humanEyeGlobeProfile(baseParams);
    assert.strictEqual(third.sections.length, savedLength);

    // Changing a profile scalar invalidates the cache key cleanly.
    const larger: ReturnType<typeof humanEyeGlobeProfile> =
      humanEyeGlobeProfile(syntheticEyeParams(30));
    assert.notStrictEqual(larger.cornealApexMm, third.cornealApexMm);

    const placed: Pick<IHumanEyePlacement, "frames"> = syntheticPlacement([
      78, 1510, 31,
    ]);
    const both: IAutoMovieViewPart[] = buildHumanEyeGlobes(placed, baseParams);
    const positiveOnly: IAutoMovieViewPart[] = buildHumanEyeGlobes(
      placed,
      baseParams,
      1,
    );
    const negativeOnly: IAutoMovieViewPart[] = buildHumanEyeGlobes(
      placed,
      baseParams,
      -1,
    );
    assert.strictEqual(positiveOnly.length, 1);
    assert.strictEqual(negativeOnly.length, 1);

    function assertPartEqual(
      a: IAutoMovieViewPart,
      b: IAutoMovieViewPart,
    ): void {
      const { axis: axisA, ...dataA }: IAutoMovieViewPart = a;
      const { axis: axisB, ...dataB }: IAutoMovieViewPart = b;
      assert.deepEqual(dataA, dataB);
      for (let i: number = 0; i < a.stations.length; ++i) {
        const s: number = a.stations[i]!;
        assert.deepEqual(axisA.at(s), axisB.at(s));
      }
    }
    assertPartEqual(positiveOnly[0]!, both[0]!);
    assertPartEqual(negativeOnly[0]!, both[1]!);

    // Deterministic work-count guard: cache hits read `apexRecessionMm` once
    // (key build only, bypassing the 32-meridian loop) even across fresh spread
    // objects with unrelated `eyelidPort` changes, while changing a relevant
    // profile scalar triggers a fresh full meridian recomputation.
    function countApexRecessionReads(
      target: IHumanEyeConstructionParams,
    ): number {
      let reads: number = 0;
      const proxied: IHumanEyeConstructionParams = new Proxy(target, {
        get(
          obj: IHumanEyeConstructionParams,
          prop: string | symbol,
        ): unknown {
          if (prop === "apexRecessionMm") ++reads;
          return Reflect.get(obj, prop);
        },
      });
      humanEyeGlobeProfile(proxied);
      return reads;
    }

    // Derived miss lower bound: 1 key read + 2 reads per anterior meridian
    // across >= 13 uniform anterior angles [0, pi/2] + 1 apexDepthMm read = 28.
    const minMissReads: number = 1 + 2 * 13 + 1;
    const freshMissParams: IHumanEyeConstructionParams = syntheticEyeParams(
      26.375,
      {
        apexRecessionMm: 0.175,
      },
    );
    const missReads: number = countApexRecessionReads(freshMissParams);
    assert.ok(
      missReads >= minMissReads,
      `expected cache miss to compute full anterior meridian loop (>= ${minMissReads} reads), got ${missReads}`,
    );

    const hitReads: number = countApexRecessionReads({
      ...freshMissParams,
      eyelidPort: { ...freshMissParams.eyelidPort, columns: 72 },
    });
    assert.strictEqual(
      hitReads,
      1,
      `expected cache hit across unrelated eyelidPort change to read apexRecessionMm once, got ${hitReads}`,
    );

    const changedReads: number = countApexRecessionReads({
      ...freshMissParams,
      apexRecessionMm: 0.225,
    });
    assert.ok(
      changedReads >= minMissReads,
      `expected changed apexRecessionMm to miss cache (>= ${minMissReads} reads), got ${changedReads}`,
    );

    // In-place mutation of the exact same params object must still invalidate
    // the value-keyed cache cleanly (zero stale WeakMap-style identity hit).
    const mutableParams: {
      -readonly [K in keyof IHumanEyeConstructionParams]: IHumanEyeConstructionParams[K];
    } = { ...freshMissParams };
    const beforeInPlace: ReturnType<typeof humanEyeGlobeProfile> =
      humanEyeGlobeProfile(mutableParams);
    mutableParams.apexRecessionMm = 0.275;
    const inPlaceReads: number = countApexRecessionReads(mutableParams);
    assert.ok(
      inPlaceReads >= minMissReads,
      `in-place mutation of apexRecessionMm must miss cache (>= ${minMissReads} reads), got ${inPlaceReads}`,
    );
    const afterInPlace: ReturnType<typeof humanEyeGlobeProfile> =
      humanEyeGlobeProfile(mutableParams);
    assert.notStrictEqual(
      afterInPlace.cornealApexMm,
      beforeInPlace.cornealApexMm,
    );
  });

  test("AutoMovieHumanF1.eyePieces does zero work on unrelated faces and realizes only one globe when reflecting bilateral eyes", (): void => {
    const assembly: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();

    const skippedProfile: IHumanConstructionProfile =
      createHumanConstructionProfile();
    const skippedPieces: IAutoMovieHumanF1.IPiece[] =
      AutoMovieHumanF1.eyePieces(
        assembly,
        [{ name: "trunk" }, { name: "mouth.sac" }],
        0.002,
        skippedProfile,
      );
    assert.strictEqual(skippedPieces.length, 0);
    assert.strictEqual(skippedProfile.eyeRealization, undefined);
    assert.strictEqual(skippedProfile.eyeGlobesReflected, 0);
    assert.strictEqual(skippedProfile.pieces.length, 0);

    const bilateralProfile: IHumanConstructionProfile =
      createHumanConstructionProfile();
    const bilateralPieces: IAutoMovieHumanF1.IPiece[] =
      AutoMovieHumanF1.eyePieces(
        assembly,
        [{ name: "cut.eye.pocket" }, { name: "cut.eye.pocket.mirror" }],
        0.002,
        bilateralProfile,
      );
    assert.deepEqual(
      bilateralPieces.map((p: IAutoMovieHumanF1.IPiece): string => p.name),
      ["eye.globe", "eye.globe.mirror"],
    );
    assert.ok(bilateralProfile.eyeRealization !== undefined);
    assert.strictEqual(
      bilateralProfile.eyeRealization.counters.loftsCreated,
      1,
      "bilateral eyePieces must realize only the single positive globe loft",
    );
    assert.strictEqual(bilateralProfile.eyeRealization.counters.merges, 0);
    assert.strictEqual(bilateralProfile.eyeGlobesReflected, 1);
    assert.strictEqual(bilateralProfile.pieces.length, 2);
    assert.strictEqual(
      bilateralPieces[0]!.positions.length,
      bilateralPieces[1]!.positions.length,
    );
    assert.strictEqual(
      bilateralPieces[0]!.indices.length,
      bilateralPieces[1]!.indices.length,
    );
  });
});
