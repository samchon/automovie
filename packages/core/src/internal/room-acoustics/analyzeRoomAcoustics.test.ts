import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieAcousticRequest,
  IAutoMovieAcousticSource,
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisRun,
  IAutoMovieAnalysisSample,
  IAutoMovieAnalysisWarning,
} from "@automovie/interface";
import { describe, test } from "vitest";
import { analyzeRoomAcoustics } from "./analyzeRoomAcoustics";

/*
 * The hall: 100 m3 bounded by 100 m2 at absorption 0.5, so A = 50 sabins,
 * T60 = 0.161 * 100 / 50 = 0.322 s and R = 50 / (1 - 0.5) = 100 m2. The fan
 * radiates Lw = 80 dB (W = 1e8 reference units) with Q = 0.24 pi, so at 1 m
 * the direct field is 1e8 * 0.24 pi / (4 pi) = 0.06e8 and the diffuse field is
 * 4 * 1e8 / 100 = 0.04e8, giving 10 log10(1e7) = 70 dB.
 */
const FAN: IAutoMovieAcousticSource = {
  id: "fan",
  position: { x: 0, y: 0, z: 0 },
  soundPower: 80,
  directivity: 0.24 * Math.PI,
};

function request(
  overrides: Partial<IAutoMovieAcousticRequest> = {},
): IAutoMovieAcousticRequest {
  return {
    id: "hall-acoustics",
    subject: "space:hall",
    inputRevision: "r7",
    volume: 100,
    surfaces: [{ id: "boundaries", area: 100, absorption: 0.5 }],
    partitions: [
      { id: "wall", area: 10, transmissionLoss: 30 },
      { id: "door", area: 1, transmissionLoss: 10 },
    ],
    sources: [FAN],
    receivers: [{ id: "desk", position: { x: 1, y: 0, z: 0 } }],
    targets: [],
    ...overrides,
  };
}

function study(
  overrides: Partial<IAutoMovieAcousticRequest> = {},
): IAutoMovieAnalysisRun {
  const result: ReturnType<typeof analyzeRoomAcoustics> = analyzeRoomAcoustics({
    request: request(overrides),
  });
  assert.ok(result.success);
  return result.value;
}

function metricOf(
  run: IAutoMovieAnalysisRun,
  key: string,
): IAutoMovieAnalysisMetric {
  assert.ok(run.outcome.success);
  const found: IAutoMovieAnalysisMetric | undefined = run.outcome.metrics.find(
    (metric: IAutoMovieAnalysisMetric): boolean => metric.key === key,
  );
  assert.ok(found !== undefined, `metric ${key} is reported`);
  return found;
}

function valueOf(run: IAutoMovieAnalysisRun, key: string): number {
  const value: number | null = metricOf(run, key).value;
  assert.ok(value !== null, `metric ${key} has a value`);
  return value;
}

function gapOf(run: IAutoMovieAnalysisRun, key: string): [string, string] {
  const metric: IAutoMovieAnalysisMetric = metricOf(run, key);
  return [metric.status, metric.gap?.reason ?? ""];
}

function samplesOf(run: IAutoMovieAnalysisRun): IAutoMovieAnalysisSample[] {
  assert.ok(run.outcome.success);
  return run.outcome.samples;
}

function warningsOf(run: IAutoMovieAnalysisRun): [string, string | null][] {
  assert.ok(run.outcome.success);
  return run.outcome.warnings.map(
    (warning: IAutoMovieAnalysisWarning): [string, string | null] => [
      warning.code,
      warning.subject,
    ],
  );
}

describe("analyzeRoomAcoustics", (): void => {
  test("reports the Sabine room, the receiver level and the composite partition loss by hand arithmetic", (): void => {
    const hall: IAutoMovieAnalysisRun = study();
    assert.equal(hall.domain, "acoustic");
    assert.ok(nclose(valueOf(hall, "room.absorptionArea"), 50));
    assert.ok(nclose(valueOf(hall, "room.reverberationTime"), 0.322));
    assert.ok(nclose(valueOf(hall, "room.constant"), 100));
    // tau = (10 * 1e-3 + 1 * 1e-1) / 11 = 0.01, so the composite loss is 20 dB.
    assert.ok(nclose(valueOf(hall, "partition.compositeTransmissionLoss"), 20));
    assert.ok(nclose(valueOf(hall, "room.soundPressureLevel"), 70, 1e-9));
    assert.ok(nclose(valueOf(hall, "room.soundPressureLevel.max"), 70, 1e-9));
    assert.deepEqual(
      samplesOf(hall).map((sample: IAutoMovieAnalysisSample): [string, string] => [
        sample.id,
        sample.key,
      ]),
      [["desk", "room.soundPressureLevel"]],
    );
    assert.ok(nclose(samplesOf(hall)[0]!.value, 70, 1e-9));
    assert.equal(
      metricOf(hall, "room.speechTransmissionIndex").status,
      "unsupported",
      "an impulse-response metric is unsupported inside an otherwise solved run",
    );
  });

  test("averages receivers by energy, not by decibel, and keeps one sample per receiver", (): void => {
    // At 2 m the direct field falls to 0.015e8 while the diffuse 0.04e8 stays.
    const pair: IAutoMovieAnalysisRun = study({
      receivers: [
        { id: "near", position: { x: 1, y: 0, z: 0 } },
        { id: "far", position: { x: 0, y: 2, z: 0 } },
      ],
    });
    const far: number = 80 + 10 * Math.log10(0.055);
    assert.deepEqual(
      samplesOf(pair).map((sample: IAutoMovieAnalysisSample): string => sample.id),
      ["near", "far"],
    );
    assert.ok(nclose(samplesOf(pair)[0]!.value, 70, 1e-9));
    assert.ok(nclose(samplesOf(pair)[1]!.value, far, 1e-9));
    assert.ok(
      nclose(
        valueOf(pair, "room.soundPressureLevel"),
        80 + 10 * Math.log10((0.1 + 0.055) / 2),
        1e-9,
      ),
      "the mean is the level of the mean energy",
    );
    assert.ok(nclose(valueOf(pair, "room.soundPressureLevel.max"), 70, 1e-9));
  });

  test("sums every source's direct field and the shared diffuse field", (): void => {
    // Two fans 1 m either side of the desk double both fields: 0.12e8 + 0.08e8.
    const twin: IAutoMovieAnalysisRun = study({
      sources: [FAN, { ...FAN, id: "pump", position: { x: 2, y: 0, z: 0 } }],
    });
    assert.ok(
      nclose(valueOf(twin, "room.soundPressureLevel"), 70 + 10 * Math.log10(2), 1e-9),
    );
    // Doubling the directivity doubles the direct field only: 0.12e8 + 0.04e8.
    const beamed: IAutoMovieAnalysisRun = study({
      sources: [{ ...FAN, directivity: 0.48 * Math.PI }],
    });
    assert.ok(
      nclose(valueOf(beamed, "room.soundPressureLevel"), 80 + 10 * Math.log10(0.16), 1e-9),
    );
  });

  test("gaps the level for a missing source or receiver with its own reason", (): void => {
    const silent: IAutoMovieAnalysisRun = study({ sources: [] });
    const unheard: IAutoMovieAnalysisRun = study({ receivers: [] });
    assert.equal(gapOf(silent, "room.soundPressureLevel")[0], "not-run");
    assert.ok(gapOf(silent, "room.soundPressureLevel")[1].includes("no noise source"));
    assert.deepEqual(samplesOf(silent), []);
    assert.equal(gapOf(unheard, "room.soundPressureLevel.max")[0], "not-run");
    assert.ok(gapOf(unheard, "room.soundPressureLevel.max")[1].includes("no receiver"));
    assert.deepEqual(samplesOf(unheard), []);
    assert.ok(
      nclose(valueOf(silent, "room.reverberationTime"), 0.322),
      "the room itself is still measured",
    );
  });

  test("gaps every diffuse-field result of a room that absorbs everything or nothing", (): void => {
    const anechoic: IAutoMovieAnalysisRun = study({
      surfaces: [{ id: "boundaries", area: 100, absorption: 1 }],
    });
    const reflective: IAutoMovieAnalysisRun = study({
      surfaces: [{ id: "boundaries", area: 100, absorption: 0 }],
    });
    assert.ok(nclose(valueOf(anechoic, "room.absorptionArea"), 100));
    assert.ok(nclose(valueOf(reflective, "room.absorptionArea"), 0));
    for (const [run, phrase] of [
      [anechoic, "absorbs completely"],
      [reflective, "absorbs anything"],
    ] as const) {
      for (const key of [
        "room.reverberationTime",
        "room.constant",
        "room.soundPressureLevel",
      ]) {
        assert.equal(gapOf(run, key)[0], "not-run", key);
        assert.ok(gapOf(run, key)[1].includes(phrase), key);
      }
      assert.deepEqual(samplesOf(run), []);
    }
    // One property away from the anechoic room a diffuse field still exists.
    const nearlyDead: IAutoMovieAnalysisRun = study({
      surfaces: [{ id: "boundaries", area: 100, absorption: 0.99 }],
    });
    assert.equal(metricOf(nearlyDead, "room.reverberationTime").status, "untargeted");
    assert.ok(
      nclose(valueOf(nearlyDead, "room.reverberationTime"), (0.161 * 100) / 99, 1e-12),
    );
    assert.ok(nclose(valueOf(nearlyDead, "room.constant"), 9900, 1e-9));
  });

  test("gaps a level that underflows or overflows double precision", (): void => {
    const mute: IAutoMovieAnalysisRun = study({
      sources: [{ ...FAN, soundPower: -4000, directivity: 1 }],
    });
    const deafening: IAutoMovieAnalysisRun = study({
      sources: [{ ...FAN, soundPower: 4000, directivity: 1 }],
    });
    for (const key of ["room.soundPressureLevel", "room.soundPressureLevel.max"]) {
      assert.equal(gapOf(mute, key)[0], "not-run");
      assert.ok(gapOf(mute, key)[1].includes("no acoustic energy at all"));
      assert.equal(gapOf(deafening, key)[0], "not-run");
      assert.ok(gapOf(deafening, key)[1].includes("exceeds the range of double precision"));
    }
    assert.deepEqual(samplesOf(mute), []);
    assert.deepEqual(samplesOf(deafening), []);
  });

  test("gaps the composite loss when no partition is declared or none transmits", (): void => {
    const bare: IAutoMovieAnalysisRun = study({ partitions: [] });
    const vault: IAutoMovieAnalysisRun = study({
      partitions: [{ id: "vault", area: 10, transmissionLoss: 4000 }],
    });
    assert.equal(gapOf(bare, "partition.compositeTransmissionLoss")[0], "not-run");
    assert.ok(
      gapOf(bare, "partition.compositeTransmissionLoss")[1].includes("declares no partition"),
    );
    assert.equal(gapOf(vault, "partition.compositeTransmissionLoss")[0], "not-run");
    assert.ok(
      gapOf(vault, "partition.compositeTransmissionLoss")[1].includes("transmits nothing at all"),
    );
    // A lossless opening transmits everything: the composite loss is zero, not a gap.
    assert.ok(
      nclose(
        valueOf(
          study({ partitions: [{ id: "opening", area: 1, transmissionLoss: 0 }] }),
          "partition.compositeTransmissionLoss",
        ),
        0,
      ),
    );
  });

  test("judges targets in their own unit and warns only about keys the study never reports", (): void => {
    const target = (value: number) => ({
      key: "room.reverberationTime",
      unit: "s",
      value,
      comparison: "at-most" as const,
    });
    assert.equal(
      metricOf(study({ targets: [target(0.5)] }), "room.reverberationTime").status,
      "meets",
    );
    assert.equal(
      metricOf(study({ targets: [target(0.2)] }), "room.reverberationTime").status,
      "misses",
    );
    const hopeful: IAutoMovieAnalysisRun = study({
      targets: [
        { key: "room.clarity", unit: "dB", value: 0, comparison: "at-least" },
        target(0.5),
      ],
    });
    assert.deepEqual(warningsOf(hopeful), [["target-key-unknown", "room.clarity"]]);
    assert.equal(metricOf(hopeful, "room.reverberationTime").status, "meets");
    // A reported metric that could not be measured already carries its gap.
    const unmeasured: IAutoMovieAnalysisRun = study({
      targets: [
        {
          key: "room.speechTransmissionIndex",
          unit: "ratio",
          value: 0.6,
          comparison: "at-least",
        },
      ],
    });
    assert.deepEqual(warningsOf(unmeasured), []);
    assert.equal(metricOf(unmeasured, "room.speechTransmissionIndex").status, "unsupported");
  });

  test("refuses a malformed request with no run, and a receiver on a source with a run that gaps the level", (): void => {
    const malformed: ReturnType<typeof analyzeRoomAcoustics> = analyzeRoomAcoustics({
      request: request({
        volume: 0,
        surfaces: [{ id: "wall", area: -1, absorption: 2 }],
      }),
    });
    assert.equal(malformed.success, false);
    assert.equal(malformed.value, null);
    assert.ok(!malformed.success);
    assert.deepEqual(
      malformed.errors.map((error): string => error.path),
      [
        "$input.request.volume",
        "$input.request.surfaces[0].area",
        "$input.request.surfaces[0].absorption",
      ],
    );

    // The desk is fine; the second receiver stands on the fan.
    const singular: ReturnType<typeof analyzeRoomAcoustics> = analyzeRoomAcoustics({
      request: request({
        receivers: [
          { id: "desk", position: { x: 1, y: 0, z: 0 } },
          { id: "coincident", position: { x: 0, y: 0, z: 0 } },
        ],
      }),
    });
    assert.ok(!singular.success);
    assert.deepEqual(
      singular.errors.map((error): [string, string] => [error.path, error.kind]),
      [["$input.request.receivers[1].position", "range"]],
    );
    assert.deepEqual(singular.errors[0]!.location?.point, { x: 0, y: 0, z: 0 });
    assert.ok(singular.errors[0]!.reason.includes("where the inverse square law has no value"));
    assert.ok(singular.value !== null);
    assert.deepEqual(
      gapOf(singular.value, "room.soundPressureLevel"),
      ["not-run", singular.errors[0]!.reason],
      "the level gap repeats the refusal instead of reporting the healthy receiver alone",
    );
    assert.deepEqual(samplesOf(singular.value), []);
    assert.ok(
      nclose(valueOf(singular.value, "room.reverberationTime"), 0.322),
      "the room is still measured beside the refusal",
    );
  });
});
