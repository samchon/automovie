import { nclose, throwsError, vclose } from "@automovie/config";
import { AutoMovieCoreViewAxis, AutoMovieCoreViewSection } from "@automovie/core";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieHumanEyeGlobe,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanEyePieceTask } from "../../../executable/createHumanEyePieceTask";
import { realizeHumanPiece } from "../../../executable/realizeHumanPiece";
import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";
import type { IHumanConstructionProfile } from "../../construction-profile/IHumanConstructionProfile";
import { createHumanConstructionPhaseTimer } from "../../construction-cache/createHumanConstructionPhaseTimer";
import { createHumanConstructionProfile } from "../../construction-profile/createHumanConstructionProfile";
import { placeHumanHeadAttachments } from "../../native-body/native-scaling/placeHumanHeadAttachments";
import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import type { IHumanEyeConstructionParams } from "./IHumanEyeConstructionParams";
import type { IHumanEyeGlobeSection } from "./IHumanEyeGlobeSection";
import type { IHumanEyePlacement } from "./IHumanEyePlacement";
import { buildHumanEyeGlobes } from "./buildHumanEyeGlobes";
import { cutHumanEyeOrbit } from "./cutHumanEyeOrbit";
import { humanEyeGlobeProfile } from "./humanEyeGlobeProfile";
import { readHumanEyeChamberLandmarks } from "./readHumanEyeChamberLandmarks";
import { realizeHumanEyePieces } from "./realizeHumanEyePieces";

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
  test("the seated eye and tragion move independently without changing bone frames", (): void => {
    const frames: Map<string, IAutoMovieHumanSegmentFrame> = new Map(
      syntheticPlacement([25, 8, 19]).frames,
    );
    frames.set("ear", { axes: IDENTITY, origin: [0, 5, 45] });
    const params: IHumanEyeConstructionParams = syntheticEyeParams(24);
    const neutral: ReturnType<typeof placeHumanHeadAttachments> =
      placeHumanHeadAttachments(
        frames,
        params,
        (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => point,
      );
    assert.equal(neutral.frames, frames);
    const widened: ReturnType<typeof placeHumanHeadAttachments> =
      placeHumanHeadAttachments(
        frames,
        params,
        ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
          x, y, z + Math.max(0, z - 20),
        ],
      );
    assert.ok(vclose(toVec3(widened.earShift), toVec3([0, 0, 25]), 0));
    assert.ok(vclose(toVec3(widened.frames.get("ear")!.origin), toVec3([0, 5, 70]), 0));
    assert.equal(widened.frames.get("eye"), frames.get("eye"));
    const advanced: ReturnType<typeof placeHumanHeadAttachments> =
      placeHumanHeadAttachments(
        frames,
        params,
        ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
          x > 0 ? x + 2 : x, y, z,
        ],
      );
    assert.ok(vclose(toVec3(advanced.frames.get("eye")!.origin), toVec3([27, 8, 19]), 0));
    assert.equal(advanced.frames.get("ear"), frames.get("ear"));
    assert.equal(advanced.frames.get("head"), frames.get("head"));
    assert.ok(vclose(toVec3(frames.get("ear")!.origin), toVec3([0, 5, 45]), 0));
    assert.ok(vclose(toVec3(frames.get("eye")!.origin), toVec3([25, 8, 19]), 0));
  });

  test("detached eye follows the caller's axial span across interleaved heads", (): void => {
    const frames: Map<string, IAutoMovieHumanSegmentFrame> = new Map(
      syntheticPlacement([0, 0, 30]).frames,
    );
    frames.set("foot", { axes: IDENTITY, origin: [0, -900, 120] });
    for (const diameter of [20, 26, 20]) {
      const params: IHumanEyeConstructionParams = syntheticEyeParams(diameter);
      const task: ReturnType<typeof createHumanEyePieceTask> = structuredClone(
        createHumanEyePieceTask({ frames }, params, 0.001),
      );
      assert.equal(task.frames.size, 2);
      assert.ok(task.frames.has("eye") && task.frames.has("head"));
      assert.equal("eyelidPort" in task.params, false);
      const [piece]: ReturnType<typeof realizeHumanPiece> = realizeHumanPiece(task);
      assert.ok(piece);
      assert.deepEqual(piece.diagnostics, []);
      let min: number = Infinity;
      let max: number = -Infinity;
      for (let i: number = 0; i < piece.positions.length; i += 3) {
        min = Math.min(min, piece.positions[i]!);
        max = Math.max(max, piece.positions[i]!);
      }
      // The two poles are explicit mesh vertices. The output is in metres.
      const expected: number = humanEyeGlobeDimensions.axialLength * diameter /
        (2000 * humanEyeGlobeDimensions.radial);
      assert.ok(Math.abs(max - min - expected) < 1e-9, `${max - min} vs ${expected}`);
    }
  });

  test("rejects nonfinite or folded orbital shells before caching", (): void => {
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
    assert.ok(nclose(first.cornealApexMm, second.cornealApexMm, 0));
    assert.ok(nclose(first.chamberDatumMm, second.chamberDatumMm, 0));
    assert.equal(first.sections.length, second.sections.length);
    assert.notEqual(first.sections, second.sections);
    for (let i: number = 0; i < first.sections.length; ++i) {
      assert.equal(first.sections[i], second.sections[i]);
      assert.ok(Object.isFrozen(first.sections[i]));
    }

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

    // Interleaved multi-entry cache sequence (A -> B -> A -> B, SciPy
    // MemoizeJac pattern): both entries stay cached without evicting each other.
    const interleavedA: IHumanEyeConstructionParams = syntheticEyeParams(
      27.125,
      { apexRecessionMm: 0.125 },
    );
    const interleavedB: IHumanEyeConstructionParams = syntheticEyeParams(
      27.625,
      { apexRecessionMm: 0.175 },
    );
    assert.ok(countApexRecessionReads(interleavedA) >= minMissReads);
    assert.ok(countApexRecessionReads(interleavedB) >= minMissReads);
    assert.strictEqual(countApexRecessionReads(interleavedA), 1);
    assert.strictEqual(countApexRecessionReads(interleavedB), 1);
  });

  test("realizeHumanEyePieces does zero work on unrelated faces, realizes one globe once, and reflects bilateral eyes", (): void => {
    const placed: Pick<IHumanEyePlacement, "frames"> = syntheticPlacement([
      78, 1510, 31,
    ]);
    const params: IHumanEyeConstructionParams = syntheticEyeParams(24);
    function bandName(pocket: string): string {
      return `eyelid.${pocket}`;
    }

    // 1. Unrelated faces bypass: zero param reads, zero realizations, zero pieces.
    let unrelatedParamReads: number = 0;
    const proxiedParams: IHumanEyeConstructionParams = new Proxy(params, {
      get(
        target: IHumanEyeConstructionParams,
        prop: string | symbol,
      ): unknown {
        ++unrelatedParamReads;
        return Reflect.get(target, prop);
      },
    });
    const skippedProfile: IHumanConstructionProfile =
      createHumanConstructionProfile();
    const skipped: ReturnType<typeof realizeHumanEyePieces> =
      realizeHumanEyePieces(
        placed,
        proxiedParams,
        [{ name: "trunk" }, { name: "mouth.sac" }],
        bandName,
        0.002,
        skippedProfile,
      );
    assert.strictEqual(skipped.length, 0);
    assert.strictEqual(unrelatedParamReads, 0);
    assert.strictEqual(skippedProfile.eyeRealization, undefined);
    assert.strictEqual(skippedProfile.eyeGlobesReflected, 0);
    assert.strictEqual(skippedProfile.pieces.length, 0);
    assert.strictEqual(skippedProfile.stages.length, 0);

    // 2. Bilateral admission: realizes exactly 1 positive globe loft and
    //    reflects its mesh across z = 0 for eye.globe.mirror.
    const bilateralProfile: IHumanConstructionProfile =
      createHumanConstructionProfile();
    const bilateral: ReturnType<typeof realizeHumanEyePieces> =
      realizeHumanEyePieces(
        placed,
        params,
        [{ name: "cut.eye.pocket" }, { name: "cut.eye.pocket.mirror" }],
        bandName,
        0.002,
        bilateralProfile,
      );
    assert.deepStrictEqual(
      bilateral.map((p: { readonly name: string }): string => p.name),
      ["eye.globe", "eye.globe.mirror"],
    );
    assert.ok(bilateralProfile.eyeRealization !== undefined);
    assert.strictEqual(
      bilateralProfile.eyeRealization.counters.loftsCreated,
      1,
      "bilateral realizeHumanEyePieces must realize only the single positive globe loft",
    );
    assert.strictEqual(bilateralProfile.eyeRealization.counters.merges, 0);
    assert.strictEqual(bilateralProfile.eyeGlobesReflected, 1);
    assert.strictEqual(bilateralProfile.pieces.length, 2);
    assert.strictEqual(bilateralProfile.stages.length, 1);
    assert.strictEqual(bilateralProfile.stages[0]!.stage, "eyePieces");

    const positivePiece: ReturnType<typeof realizeHumanEyePieces>[number] =
      bilateral[0]!;
    const mirroredPiece: ReturnType<typeof realizeHumanEyePieces>[number] =
      bilateral[1]!;
    assert.deepStrictEqual(positivePiece.diagnostics, []);
    assert.deepStrictEqual(mirroredPiece.diagnostics, []);
    assert.strictEqual(
      mirroredPiece.positions.length,
      positivePiece.positions.length,
    );
    assert.strictEqual(
      mirroredPiece.indices.length,
      positivePiece.indices.length,
    );
    for (let i: number = 0; i < positivePiece.positions.length; i += 3) {
      assert.strictEqual(
        mirroredPiece.positions[i],
        positivePiece.positions[i],
      );
      assert.strictEqual(
        mirroredPiece.positions[i + 1],
        positivePiece.positions[i + 1],
      );
      assert.strictEqual(
        mirroredPiece.positions[i + 2],
        -positivePiece.positions[i + 2]!,
      );
    }

    // 3. Positive-only and mirror-only (via bandName) admission contracts.
    const positiveOnlyProfile: IHumanConstructionProfile =
      createHumanConstructionProfile();
    const positiveOnly: ReturnType<typeof realizeHumanEyePieces> =
      realizeHumanEyePieces(
        placed,
        params,
        [{ name: "cut.eye.pocket" }],
        bandName,
        0.002,
        positiveOnlyProfile,
      );
    assert.deepStrictEqual(
      positiveOnly.map((p: { readonly name: string }): string => p.name),
      ["eye.globe"],
    );
    assert.strictEqual(positiveOnlyProfile.eyeGlobesReflected, 0);
    assert.strictEqual(
      positiveOnlyProfile.eyeRealization!.counters.loftsCreated,
      1,
    );

    const mirrorOnlyProfile: IHumanConstructionProfile =
      createHumanConstructionProfile();
    const mirrorOnly: ReturnType<typeof realizeHumanEyePieces> =
      realizeHumanEyePieces(
        placed,
        params,
        [{ name: bandName("eye.pocket.mirror") }],
        bandName,
        0.002,
        mirrorOnlyProfile,
      );
    assert.deepStrictEqual(
      mirrorOnly.map((p: { readonly name: string }): string => p.name),
      ["eye.globe.mirror"],
    );
    assert.strictEqual(mirrorOnlyProfile.eyeGlobesReflected, 1);
    assert.strictEqual(
      mirrorOnlyProfile.eyeRealization!.counters.loftsCreated,
      1,
    );
  });

  test("cutHumanEyeOrbit records exclusive eye.cut.pocketPart and eye.cut.eyelidPort phases bit-identically", (): void => {
    const stations: number[] = Array.from(
      { length: 11 },
      (_: unknown, i: number): number => i * 20,
    );
    function constantOutline(
      name: string,
      value: number,
    ): IAutoMovieViewPart.IOutline {
      return {
        knots: stations.map(
          (station: number, i: number): IAutoMovieViewPart.IKnot => ({
            site: `${name}.${i}`,
            station,
            value,
          }),
        ),
      };
    }
    const trunk: IAutoMovieViewPart = {
      name: "trunk",
      axis: AutoMovieCoreViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      stations,
      front: {
        positive: constantOutline("front.pos", 80),
        negative: constantOutline("front.neg", -80),
      },
      side: {
        positive: constantOutline("side.pos", 80),
        negative: constantOutline("side.neg", -80),
      },
      fullness: {
        kind: "shoulder",
        shoulder: constantOutline("shoulder", AutoMovieCoreViewSection.ELLIPSE),
      },
      order: 16,
      samples: 64,
    };
    const points: ReadonlyMap<string, AutoMovieVector3Tuple> = new Map<
      string,
      AutoMovieVector3Tuple
    >([
      ["endocanthion", [74, 100, 18]],
      ["exocanthion", [74, 100, 42]],
    ]);
    const placed: IHumanEyePlacement = {
      frames: new Map<string, IAutoMovieHumanSegmentFrame>([
        ["head", { origin: [0, 100, 0], axes: IDENTITY }],
        ["eye", { origin: [68, 100, 30], axes: IDENTITY }],
      ]),
      point: (name: string): AutoMovieVector3Tuple => {
        const value: AutoMovieVector3Tuple | undefined = points.get(name);
        if (value === undefined) throw new Error(`missing landmark ${name}`);
        return value;
      },
    };
    const params: IHumanEyeConstructionParams = syntheticEyeParams(24, {
      conjunctivalGapMm: 0.5,
      eyelidPort: {
        referenceCanthalSpanMm: 24,
        rimCentreMm: [0, 0],
        columns: 24,
        rows: 4,
        railScanMm: 0.5,
        hostArches: {
          tipFilletMm: 0.4,
          upper: [
            [-6, 0],
            [-3, 2.25],
            [0, 3],
            [3, 2.25],
            [6, 0],
          ],
          lower: [
            [-6, 0],
            [-3, -2.25],
            [0, -3],
            [3, -2.25],
            [6, 0],
          ],
        },
        pocketArches: {
          tipFilletMm: 0.4,
          upper: [
            [-7, 0],
            [-3.5, 2.6],
            [0, 3.5],
            [3.5, 2.6],
            [7, 0],
          ],
          lower: [
            [-7, 0],
            [-3.5, -2.6],
            [0, -3.5],
            [3.5, -2.6],
            [7, 0],
          ],
        },
      },
    });
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };

    const baseline: IAutoMovieConstructionNode = cutHumanEyeOrbit(
      placed,
      host,
      "trunk",
      new Map<string, IAutoMovieViewPart>([["trunk", trunk]]),
      params,
    );
    const profile: IHumanConstructionProfile = createHumanConstructionProfile();
    const timer: IHumanConstructionPhaseTimer =
      createHumanConstructionPhaseTimer(profile);
    const profiled: IAutoMovieConstructionNode = cutHumanEyeOrbit(
      placed,
      host,
      "trunk",
      new Map<string, IAutoMovieViewPart>([["trunk", trunk]]),
      params,
      undefined,
      undefined,
      timer,
    );

    assert.deepEqual(profiled, baseline);
    for (const key of ["eye.cut.pocketPart", "eye.cut.eyelidPort"]) {
      const entry:
        | { readonly exclusiveMs: number; readonly calls: number }
        | undefined = profile.phases[key];
      assert.ok(entry !== undefined, `expected phase ${key}`);
      assert.strictEqual(entry.calls, 1);
      assert.ok(Number.isFinite(entry.exclusiveMs) && entry.exclusiveMs >= 0);
    }
  });
});
