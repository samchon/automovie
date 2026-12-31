import { throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieDeriveSoundPropagation, IAutoMovieSoundPropagationProfile } from "@automovie/interface";

import { deriveSoundPropagation } from "./deriveSoundPropagation";
import { prepareSoundPropagation } from "./prepareSoundPropagation";
import { createSoundPropagationTestInputs } from "../test/engine/audio/createSoundPropagationTestInputs";

const PROFILE: IAutoMovieSoundPropagationProfile = {
  id: "air",
  speedOfSoundMetersPerSecond: 340,
  distanceGain: { kind: "softened-inverse-square-v1", coefficient: 0.08 },
  spectral: { kind: "broadband-high-frequency-v1", absorptionDbPerMeter: 0.02 },
  segmentBoundary: "carry-across-cut",
  assumptions: ["still air at 15 C"],
};

function props(overrides: Partial<IAutoMovieDeriveSoundPropagation.IProps>): IAutoMovieDeriveSoundPropagation.IProps {
  return { distanceMeters: 34, emissionFrame: 10, segmentEndFrame: 20, fps: 24, totalFrames: 100, profile: PROFILE, ...overrides };
}

describe("deriveSoundPropagation", (): void => {
  test("Reject blank sound propagation profile identifiers before deriving the response", () => {
    for (const n of [8, 16]) {
      let reads = 0;
      let absorptionReads = 0;
      const bands = Array.from({ length: n }, (_, i) => ({
        hz: i + 1,
        get absorptionDbPerMeter(): number { ++absorptionReads; return 1; },
      }));
      for (const id of ["", " ".repeat(n), "\t\n"]) {
        const result = prepareSoundPropagation(props({ profile: {
          ...PROFILE, spectral: { kind: "octave-bands-v1", bands },
          get id() { ++reads; return id; },
        } }));
        assert.ok(!result.success);
        assert.deepEqual(result.errors.map(({ path, value }) => [path, value]),
          [["$input.profile.id", id]]);
      }
      assert.equal(reads, 3);
      assert.equal(absorptionReads, 3 * n);
      const invalid = prepareSoundPropagation(props({ profile: {
        ...PROFILE, id: "", speedOfSoundMetersPerSecond: -1, assumptions: [],
      } }));
      assert.ok(!invalid.success);
      assert.deepEqual(invalid.errors.map(({ path }) => path), [
        "$input.profile.id", "$input.profile.speedOfSoundMetersPerSecond", "$input.profile.assumptions",
      ]);
    }
    const original = "  air  ";
    assert.equal(deriveSoundPropagation(props({ profile: { ...PROFILE, id: original } })).profile, original);
  });

  test("arrives after distance over speed, addressed by the nearest film frame, with closed-form gains", (): void => {
    // 34 m / 340 m/s = 0.1 s = 2.4 frames -> 2.
    assert.deepEqual(deriveSoundPropagation(props({})), {
      profile: "air",
      arrivalFrame: 12,
      arrivalTimeSeconds: 10 / 24 + 34 / 340,
      distanceGain: 1 / (1 + 0.08 * 34 * 34),
      highFrequencyGain: Math.pow(10, (-0.02 * 34) / 20),
      boundary: "inside-segment",
    });
  });

  test("carries or trims an arrival at or past the segment end by the profile's policy", (): void => {
    assert.equal(deriveSoundPropagation(props({ segmentEndFrame: 12 })).boundary, "carried-across-cut");
    assert.equal(
      deriveSoundPropagation(props({ segmentEndFrame: 12, profile: { ...PROFILE, segmentBoundary: "trim-at-segment" } })).boundary,
      "trimmed-at-segment",
    );
  });

  test("gives no spectral gain without a spectral law, and unit gains at zero distance", (): void => {
    const none = deriveSoundPropagation(props({ profile: { ...PROFILE, spectral: { kind: "none" } } }));
    assert.equal(none.highFrequencyGain, null);
    const here = deriveSoundPropagation(props({ distanceMeters: 0 }));
    assert.equal(here.arrivalFrame, 10);
    assert.equal(here.distanceGain, 1);
    assert.equal(here.highFrequencyGain, 1);
  });

  test("falls by 6 dB for each doubling beyond the source's own reference, else the profile's", (): void => {
    const inverse: IAutoMovieSoundPropagationProfile = { ...PROFILE, distanceGain: { kind: "inverse-distance-v1", referenceMeters: 2 } };
    assert.equal(deriveSoundPropagation(props({ profile: inverse, distanceMeters: 16 })).distanceGain, 1 / 8);
    assert.equal(deriveSoundPropagation(props({ profile: inverse, distanceMeters: 16, referenceMeters: 8 })).distanceGain, 1 / 2);
    assert.equal(deriveSoundPropagation(props({ profile: inverse, distanceMeters: 1 })).distanceGain, 1);
    // The softened law knows no reference.
    assert.equal(deriveSoundPropagation(props({ referenceMeters: 8 })).distanceGain, 1 / (1 + 0.08 * 34 * 34));
    assert.throws((): unknown => deriveSoundPropagation(props({ referenceMeters: 0 })), /reference distance must be positive/);
    assert.throws(
      (): unknown => deriveSoundPropagation(props({ profile: { ...PROFILE, distanceGain: { kind: "inverse-distance-v1", referenceMeters: 0 } } })),
      /reference distance must be positive/,
    );
  });

  test("takes the declared decibels per metre from each band and refuses bands without an order", (): void => {
    const banded = (...bands: [number, number][]): IAutoMovieSoundPropagationProfile => ({ ...PROFILE, spectral: {
      kind: "octave-bands-v1", bands: bands.map(([hz, absorptionDbPerMeter]) => ({ hz, absorptionDbPerMeter })),
    } });
    const { bandGains, highFrequencyGain } = deriveSoundPropagation(props({ distanceMeters: 100, profile: banded([1000, 0], [4000, 0.02], [8000, 0.1]) }));
    assert.equal(highFrequencyGain, null);
    // 0, 2 and 10 dB over 100 m.
    assert.deepEqual(bandGains!.map(({ hz }): number => hz), [1000, 4000, 8000]);
    for (const [i, loss] of [0, 2, 10].entries())
      assert.ok(Math.abs(20 * Math.log10(bandGains![i]!.gain) + loss) < 1e-9);
    assert.throws((): unknown => deriveSoundPropagation(props({ profile: banded() })), /at least one band/);
    assert.throws((): unknown => deriveSoundPropagation(props({ profile: banded([4000, 0], [4000, 0]) })), /rising frequencies/);
    assert.throws((): unknown => deriveSoundPropagation(props({ profile: banded([4000, -1]) })), /band absorption must be non-negative/);
  });

  test("refuses negative distance, out-of-film frames, a late arrival and blank assumptions", (): void => {
    const cases: [Partial<IAutoMovieDeriveSoundPropagation.IProps>, RegExp][] = [
      [{ distanceMeters: -1 }, /distance must be non-negative/],
      [{ emissionFrame: 100, segmentEndFrame: 101, totalFrames: 100 }, /emission frame lies outside the film/],
      [{ segmentEndFrame: 101 }, /segment end lies outside/],
      [{ segmentEndFrame: 10 }, /segment end frame must be an integer at least 11/],
      [{ distanceMeters: 3400, totalFrames: 100 }, /arrival frame 250 lies outside the 100-frame film/],
      [{ profile: { ...PROFILE, assumptions: [" "] } }, /non-blank physical assumptions/],
      [{ profile: { ...PROFILE, speedOfSoundMetersPerSecond: 0 } }, /speed must be positive/],
    ];
    for (const [overrides, message] of cases) assert.throws((): unknown => deriveSoundPropagation(props(overrides)), message);
  });

  test("propagation clock, distance, physical profile and out-of-film arrival boundaries refuse unsupported inputs", (): void => {
    const { profile }: ReturnType<typeof createSoundPropagationTestInputs> =
      createSoundPropagationTestInputs();

    assert.deepEqual({
        assumptions: throwsError(
          (): ReturnType<typeof deriveSoundPropagation> =>
            deriveSoundPropagation({
              distanceMeters: 1,
              emissionFrame: 0,
              segmentEndFrame: 1,
              fps: 24,
              totalFrames: 2,
              profile: { ...profile(), assumptions: [] },
            }),
          "assumptions",
        ),
        outside: throwsError(
          (): ReturnType<typeof deriveSoundPropagation> =>
            deriveSoundPropagation({
              distanceMeters: 100,
              emissionFrame: 1,
              segmentEndFrame: 2,
              fps: 10,
              totalFrames: 3,
              profile: profile(),
            }),
          "outside",
        ),
        coefficient: throwsError(
          (): ReturnType<typeof deriveSoundPropagation> =>
            deriveSoundPropagation({
              distanceMeters: 1,
              emissionFrame: 0,
              segmentEndFrame: 2,
              fps: 10,
              totalFrames: 3,
              profile: {
                ...profile(),
                distanceGain: {
                  kind: "softened-inverse-square-v1",
                  coefficient: -1,
                },
              },
            }),
          "coefficient",
        ),
      }, { assumptions: true, outside: true, coefficient: true }, "invalid or out-of-film propagation is refused without fallback");

    function propagate(
      values: Partial<
        Pick<
          Parameters<typeof deriveSoundPropagation>[0],
          | "distanceMeters"
          | "emissionFrame"
          | "segmentEndFrame"
          | "fps"
          | "totalFrames"
        >
      > = {},
      selected: IAutoMovieSoundPropagationProfile = profile(),
    ): ReturnType<typeof deriveSoundPropagation> {
      return deriveSoundPropagation({
        distanceMeters: 1,
        emissionFrame: 0,
        segmentEndFrame: 2,
        fps: 10,
        totalFrames: 3,
        profile: selected,
        ...values,
      });
    }

    assert.deepEqual({
        distanceNegative: throwsError(
          (): ReturnType<typeof propagate> => propagate({ distanceMeters: -1 }),
          "non-negative",
        ),
        emissionNegative: throwsError(
          (): ReturnType<typeof propagate> => propagate({ emissionFrame: -1 }),
          "integer at least 0",
        ),
        segmentBeforeEmission: throwsError(
          (): ReturnType<typeof propagate> => propagate({ segmentEndFrame: 0 }),
          "integer at least 1",
        ),
        fpsZero: throwsError(
          (): ReturnType<typeof propagate> => propagate({ fps: 0 }),
          "positive",
        ),
        totalZero: throwsError(
          (): ReturnType<typeof propagate> => propagate({ totalFrames: 0 }),
          "integer at least 1",
        ),
        emissionOutside: throwsError(
          (): ReturnType<typeof propagate> =>
            propagate({ emissionFrame: 3, segmentEndFrame: 4 }),
          "emission frame lies outside",
        ),
        segmentOutside: throwsError(
          (): ReturnType<typeof propagate> => propagate({ segmentEndFrame: 4 }),
          "segment end lies outside",
        ),
        speedZero: throwsError(
          (): ReturnType<typeof propagate> =>
            propagate({}, { ...profile(), speedOfSoundMetersPerSecond: 0 }),
          "speed must be positive",
        ),
        blankAssumption: throwsError(
          (): ReturnType<typeof propagate> =>
            propagate({}, { ...profile(), assumptions: [" "] }),
          "assumptions",
        ),
        absorptionNegative: throwsError(
          (): ReturnType<typeof propagate> =>
            propagate(
              {},
              {
                ...profile(),
                spectral: {
                  kind: "broadband-high-frequency-v1",
                  absorptionDbPerMeter: -1,
                },
              },
            ),
          "absorption must be non-negative",
        ),
      }, {
        distanceNegative: true,
        emissionNegative: true,
        segmentBeforeEmission: true,
        fpsZero: true,
        totalZero: true,
        emissionOutside: true,
        segmentOutside: true,
        speedZero: true,
        blankAssumption: true,
        absorptionNegative: true,
      }, "every numeric and profile precondition refuses its negative boundary");
  });
});
