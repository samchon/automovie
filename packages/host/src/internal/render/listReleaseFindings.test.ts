import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { listReleaseFindings } from "./listReleaseFindings";

/** Blocks only confirmed findings and unresolved required coverage. */
const GATE: AutoMovieHostRender.IRenderVideoReleasePolicy = {
  isBlockingInspectionFinding: (
    finding: IAutoMovieInspectionDiagnostics.IFinding,
  ): boolean => finding.confidence === "confirmed",
  isUnresolvedRequiredCoverage: (
    coverage: IAutoMovieInspectionDiagnostics.ICoverage,
  ): boolean => coverage.required && !coverage.success,
};

const MISSING: IAutoMovieDeliveryContentAudit.IStream = {
  success: false,
  type: "missing",
};

describe("listReleaseFindings", () => {
  test("ranks blocking episodes by count and identifies the earliest affected paths", () => {
    const later: IAutoMovieInspectionDiagnostics.IObservation = observation(
      "collision",
      "confirmed",
      3,
      72,
    );
    const earlier: IAutoMovieInspectionDiagnostics.IObservation = observation(
      "collision",
      "confirmed",
      1,
      24,
    );
    const other: IAutoMovieInspectionDiagnostics.IObservation = {
      ...later,
      finding: { ...later.finding, paths: ["actor", "table"] },
    };
    const located: IAutoMovieInspectionDiagnostics.IObservation = {
      ...earlier,
      finding: { ...earlier.finding, paths: ["actor", "chair"] },
    };
    const diagnostics: IAutoMovieInspectionDiagnostics.IAudit = audit({
      blocking: true,
      episodes: [
        ...["a", "b", "c", "d", "e"].map(
          (code: string): IAutoMovieInspectionDiagnostics.IEpisode => {
            const item: IAutoMovieInspectionDiagnostics.IObservation =
              observation(code, "confirmed", 5);
            return episode(item, item);
          },
        ),
        episode(other, other),
        episode(located, located),
      ],
    });
    const details: string[] = listReleaseFindings(GATE, diagnostics, []);
    assert.deepEqual(details, [
      "collision at frame 24 (1 s) [2 episodes: actor, table, chair]",
      ...["a", "b", "c", "d", "e"].map((code: string): string => `${code} (5 s)`),
    ]);
  });

  test("reports nothing without diagnostics or blocking delivery findings", () => {
    assert.deepEqual(listReleaseFindings(GATE, null, []), []);
    assert.deepEqual(
      listReleaseFindings(GATE, undefined, [stream(false, "late")]),
      [],
    );
    assert.deepEqual(listReleaseFindings(GATE, audit({}), []), []);
  });

  test("places an inspection episode at its first blocking observation, else at its worst", () => {
    const early: IAutoMovieInspectionDiagnostics.IEpisode = episode(
      observation("contact", "confirmed", 0.5, 12),
      observation("contact", "confirmed", 1.25, 30),
    );
    const late: IAutoMovieInspectionDiagnostics.IEpisode = episode(
      observation("contact", "candidate", 0.5, 12),
      observation("penetration", "confirmed", 1.25),
    );
    assert.deepEqual(
      listReleaseFindings(
        GATE,
        audit({ blocking: true, episodes: [early] }),
        [],
      ),
      ["contact at frame 12 (0.5 s)"],
    );
    assert.deepEqual(
      listReleaseFindings(
        GATE,
        audit({ blocking: true, episodes: [late] }),
        [],
      ),
      ["penetration (1.25 s)"],
    );
  });

  test("takes the first episode the gate blocks and reports a generic failure when none does", () => {
    const candidate: IAutoMovieInspectionDiagnostics.IEpisode = episode(
      observation("soft", "candidate", 0, 0),
      observation("soft", "candidate", 0, 0),
    );
    const confirmed: IAutoMovieInspectionDiagnostics.IEpisode = episode(
      observation("hard", "confirmed", 2, 48),
      observation("hard", "confirmed", 2, 48),
    );
    assert.deepEqual(
      listReleaseFindings(
        GATE,
        audit({ blocking: true, episodes: [candidate, confirmed] }),
        [],
      ),
      ["hard at frame 48 (2 s)"],
    );
    assert.deepEqual(
      listReleaseFindings(
        GATE,
        audit({ blocking: true, episodes: [candidate] }),
        [],
      ),
      ["Scene inspection failed"],
    );
  });

  test("names the first unresolved required coverage and its range start", () => {
    const met: IAutoMovieInspectionDiagnostics.ICoverageRange = range(
      "reach",
      true,
      true,
      0.25,
      6,
    );
    const optional: IAutoMovieInspectionDiagnostics.ICoverageRange = range(
      "gaze",
      false,
      false,
      0.5,
      12,
    );
    const deferred: IAutoMovieInspectionDiagnostics.ICoverageRange = range(
      "contact",
      true,
      false,
      1.5,
    );
    assert.deepEqual(
      listReleaseFindings(
        GATE,
        audit({ unresolved: true, coverage: [met, optional, deferred] }),
        [],
      ),
      ["Required scene contact coverage is unresolved (1.5 s)"],
    );
    assert.deepEqual(
      listReleaseFindings(
        GATE,
        audit({ unresolved: true, coverage: [met] }),
        [],
      ),
      ["Required scene inspection coverage is unresolved"],
    );
  });

  test("lists blocking stream findings and timed content findings in delivery order", () => {
    const findings: IAutoMovieDeliveryContentAudit.IFinding[] = [
      stream(true, "no audio stream"),
      content("black", 48, [1, 24], 48),
      content("frozen", 3, [1, 2]),
      content("silence", 1, [1, 1], undefined, false),
    ];
    assert.deepEqual(listReleaseFindings(GATE, null, findings), [
      "audio: no audio stream",
      "unexpected black at frame 48 (2 s) to 2.042 s: the encoding added it, the drawn film does not have it; delivery.allowances cannot cover it",
      "unexpected frozen (1.5 s) to 2 s: the encoding added it, the drawn film does not have it; delivery.allowances cannot cover it",
    ]);
  });

  test("gives the allowance of a drawn stretch and the reason a stretch was not compared", () => {
    assert.deepEqual(
      listReleaseFindings(
        GATE,
        null,
        [
          content("silence", 1, [1, 2], undefined, true, "drawn"),
          content("black", 0, [1, 24], 0, true, "unclassified"),
          content("silence", 3, [1, 1], undefined, true, "unclassified"),
        ],
        undefined,
        {
          streams: { video: MISSING, audio: [] },
          reference: { video: { success: false, type: "uncovered", reason: "no frames" } },
        },
      ),
      [
        'drawn silence (0.5 s) to 1 s: the soundtrack given to the encoder has it; when it is meant, add { detector: "silence", start: { ticks: 1, timeBase: [1, 2] }, end: { ticks: 2, timeBase: [1, 2] } } to delivery.allowances',
        "unclassified black at frame 0 (0 s) to 0.042 s: the drawn film could not be compared (no frames), so the encoding may have added it; delivery.allowances cannot cover it",
        "unclassified silence (3 s) to 4 s: the soundtrack given to the encoder could not be compared (its measurement does not cover the film), so the encoding may have added it; delivery.allowances cannot cover it",
      ],
    );
  });

  test("names the sound track by its role and reads the input of its own place", () => {
    const track = (index: number): IAutoMovieDeliveryContentAudit.IStream => ({
      success: true,
      index,
      start: { ticks: 0, timeBase: [1, 1] },
      end: { ticks: 4, timeBase: [1, 1] },
      continuous: true,
      observations: [],
    });
    assert.deepEqual(
      listReleaseFindings(
        GATE,
        null,
        [
          { kind: "missing-stream", blocking: true, media: "audio", role: "effects", reason: "The commissioned stream is absent" },
          {
            kind: "content",
            outcome: "unclassified",
            blocking: true,
            media: "audio",
            streamIndex: 2,
            role: "commentary",
            detector: "silence",
            start: { ticks: 1, timeBase: [1, 1] },
            end: { ticks: 2, timeBase: [1, 1] },
          },
        ],
        undefined,
        {
          streams: { video: MISSING, audio: [track(1), track(2)] },
          reference: {
            audio: [track(0), { success: false, type: "uncovered", reason: "no samples" }],
          },
        },
      ),
      [
        'audio "effects": The commissioned stream is absent',
        'unclassified silence (1 s) to 2 s: the soundtrack "commentary" given to the encoder could not be compared (no samples), so the encoding may have added it; delivery.allowances cannot cover it',
      ],
    );
  });

  test("drops only content detectors the delivery does not check", () => {
    const findings: IAutoMovieDeliveryContentAudit.IFinding[] = [
      content("black", 0, [1, 24], 0),
      content("frozen", 24, [1, 24], 24),
      stream(true, "uncovered tail"),
    ];
    assert.deepEqual(listReleaseFindings(GATE, null, findings, ["frozen"]), [
      "unexpected frozen at frame 24 (1 s) to 1.042 s: the encoding added it, the drawn film does not have it; delivery.allowances cannot cover it",
      "audio: uncovered tail",
    ]);
  });
});

function audit(props: {
  blocking?: boolean;
  unresolved?: boolean;
  episodes?: readonly IAutoMovieInspectionDiagnostics.IEpisode[];
  coverage?: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[];
}): IAutoMovieInspectionDiagnostics.IAudit {
  return {
    observedOutputFrames: 60,
    hasBlockingFinding: props.blocking ?? false,
    unresolvedRequiredCoverage: props.unresolved ?? false,
    episodes: props.episodes ?? [],
    coverage: props.coverage ?? [],
  };
}

function observation(
  code: string,
  confidence: IAutoMovieInspectionDiagnostics.IFinding["confidence"],
  filmTime: number,
  outputFrame?: number,
): IAutoMovieInspectionDiagnostics.IObservation {
  return {
    time: outputFrame === undefined ? { filmTime } : { filmTime, outputFrame },
    finding: {
      check: "check",
      key: code,
      code,
      paths: [],
      category: "error",
      confidence,
      message: code,
      witness: {},
    },
  };
}

function episode(
  first: IAutoMovieInspectionDiagnostics.IObservation,
  worst: IAutoMovieInspectionDiagnostics.IObservation,
): IAutoMovieInspectionDiagnostics.IEpisode {
  return { scope: "film", first, worst, last: worst.time, samples: 2 };
}

function range(
  check: string,
  required: boolean,
  success: boolean,
  filmTime: number,
  outputFrame?: number,
): IAutoMovieInspectionDiagnostics.ICoverageRange {
  const time: IAutoMovieInspectionDiagnostics.ITime =
    outputFrame === undefined ? { filmTime } : { filmTime, outputFrame };
  return {
    scope: "film",
    first: time,
    last: time,
    samples: 1,
    coverage: success
      ? { check, key: check, required, success: true }
      : {
          check,
          key: check,
          required,
          success: false,
          type: "deferred",
          reason: "later",
        },
  };
}

function stream(
  blocking: boolean,
  reason: string,
): IAutoMovieDeliveryContentAudit.IFinding {
  return { kind: "uncovered", blocking, media: "audio", reason };
}

function content(
  detector: IAutoMovieDeliveryContentAudit.Detector,
  ticks: number,
  timeBase: IAutoMovieDeliveryContentAudit.Ratio,
  firstOutputFrame?: number,
  blocking: boolean = true,
  outcome: IAutoMovieDeliveryContentAudit.Outcome = "unexpected",
): IAutoMovieDeliveryContentAudit.IFinding {
  return {
    kind: "content",
    outcome,
    blocking,
    media: detector === "silence" ? "audio" : "video",
    streamIndex: 0,
    detector,
    start: { ticks, timeBase },
    end: { ticks: ticks + 1, timeBase },
    ...(firstOutputFrame === undefined ? {} : { firstOutputFrame }),
  };
}
