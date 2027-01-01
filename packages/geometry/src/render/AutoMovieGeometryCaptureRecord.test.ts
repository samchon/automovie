import { AutoMovieGeometryCaptureRecord } from "./AutoMovieGeometryCaptureRecord";
import assert from "node:assert/strict";
import { test } from "vitest";

test("checks capture time against its cell address and retained clock", (): void => {
  function refuse(value: unknown): void {
    assert.equal(AutoMovieGeometryCaptureRecord.comparison(value), null);
    const result = AutoMovieGeometryCaptureRecord.observe(value);
    assert.ok(!result.success && result.value === null);
    assert.equal(result.errors[0]?.type, "observation");
    assert.equal(result.errors[0]?.cause, "malformed");
  }

  function capture() {
    const first = clock(1, 24, 0.25);
    const last = clock(1.5, 36, 0.75);
    const interval = { start: 1, end: 1.5 };
    const finding = {
      check: "contact",
      key: "walker",
      code: "gap",
      paths: ["walker"],
      category: "error",
      confidence: "confirmed",
      message: "Foot lost contact.",
      witness: { time: clock(1.25, 30, 0.5), interval },
    };
    return {
      state: "complete",
      subject: { name: "film" },
      files: ["frame.png"],
      rows: [
        {
          index: 0,
          name: "frame",
          sheet: "sheet.png",
          row: 0,
          column: 0,
          label: null,
          selection: { kind: "whole", parts: [] },
          view: "front",
          pass: "colour",
          time: { seconds: 1, frame: 24 },
          success: true,
          file: "frame.png",
          hash: "pixels",
          fileSha256: "0".repeat(64),
          backend: null,
          camera: null,
          repeat: null,
          resolved: null,
          motionTrails: [
            {
              path: "walker",
              stationary: false,
              times: [1, 1.5],
              positions: [0, 0, 0, 1, 0.25, 0],
              samples: [
                {
                  time: first,
                  entry: 0,
                  projection: { status: "unprojectable" },
                },
                { time: last, entry: 0, projection: { status: "behind" } },
              ],
              channels: [],
            },
          ],
        },
      ],
      diagnostics: {
        observedOutputFrames: 2,
        expectedOutputFrames: 2,
        hasBlockingFinding: true,
        unresolvedRequiredCoverage: false,
        episodes: [
          {
            scope: "turn",
            first: { time: first, finding },
            worst: { time: last, finding },
            last,
            samples: 2,
          },
        ],
        coverage: [
          {
            scope: "turn",
            first,
            last,
            samples: 2,
            coverage: {
              check: "contact",
              key: "walker",
              required: true,
              success: true,
            },
          },
        ],
      },
      comparison: {
        findings: {
          success: true,
          entries: [
            {
              scope: "turn",
              check: "contact",
              key: "walker",
              state: "unmatched",
              category: "error",
              uncovered: [interval],
            },
          ],
        },
      },
    };
  }

  function clock(filmTime: number, outputFrame: number, time: number) {
    return { filmTime, outputFrame, shot: { path: "turn", time } };
  }

  const current = capture();
  const bytes = JSON.stringify(current);
  const currentComparison = AutoMovieGeometryCaptureRecord.comparison(current);
  assert(currentComparison);
  assert.equal(currentComparison.rows, current.rows);
  assert.equal(currentComparison.diagnostics, current.diagnostics);

  const source = {
    role: "hero", entity: "walker", rootPath: "/walker",
    worldFrameSha256: "a".repeat(64), manifestSha256: "b".repeat(64),
  };
  const cue = {
    id: "step", shot: "turn", entry: 0, bodies: ["walker"],
    kind: "begin", shotTime: 0.25, globalTime: 1,
  };
  const retained = {
    ...current,
    subject: { ...current.subject, fps: 24, durationSeconds: 2 },
    section: { worldRoot: source },
    playedCue: cue,
  };
  assert.deepEqual(AutoMovieGeometryCaptureRecord.worldRoot(retained), {
    subject: "film", fps: 24, durationSeconds: 2, rows: current.rows,
    files: current.files, source, cue,
  });
  assert.equal(AutoMovieGeometryCaptureRecord.worldRoot({
    ...retained, playedCue: { ...cue, entry: -1 },
  }), null);

  const currentObservation = AutoMovieGeometryCaptureRecord.observe(current);
  assert(currentObservation.success && currentObservation.value !== null);
  assert.equal(currentObservation.value.episodes, current.diagnostics.episodes);
  assert.equal(currentObservation.value.coverage, current.diagnostics.coverage);
  assert.deepEqual(currentObservation.value.unmatched[0]?.uncovered, [
    { start: 1, end: 1.5 },
  ]);
  assert.equal(JSON.stringify(current), bytes);

  const drawn = current.rows[0]!;
  const trail = drawn.motionTrails[0]!;
  const firstSample = trail.samples[0]!;
  const secondSample = trail.samples[1]!;

  for (const sampleTime of [
    { outputFrame: 24 },
    { filmTime: "1" },
    { filmTime: 1, outputFrame: -1 },
    { filmTime: 1, shot: { path: "turn" } },
    { filmTime: 1.125 },
  ]) {
    refuse({
      ...current,
      rows: [
        {
          ...drawn,
          motionTrails: [
            {
              ...trail,
              samples: [{ ...firstSample, time: sampleTime }, secondSample],
            },
          ],
        },
      ],
    });
  }
  refuse({
    ...current,
    rows: [
      {
        ...drawn,
        motionTrails: [
          {
            ...trail,
            times: [1.5, 1],
            samples: [secondSample, firstSample],
          },
        ],
      },
    ],
  });
  // A drawn row proves its still by the file digest alone.
  for (const fileSha256 of [undefined, "A".repeat(64), "0".repeat(63)])
    refuse({ ...current, rows: [{ ...drawn, fileSha256 }] });
  const episode = current.diagnostics.episodes[0]!;
  const { first } = episode;
  refuse({
    ...current,
    diagnostics: {
      ...current.diagnostics,
      episodes: [
        {
          ...episode,
          first: {
            ...first,
            finding: {
              ...first.finding,
              witness: {
                ...first.finding.witness,
                interval: { start: 2, end: 1 },
              },
            },
          },
        },
      ],
    },
  });
  // The sample that encloses the first witness is a time, and no later one than the last.
  for (const firstSample of [{ filmTime: "invalid" }, { filmTime: 1.75 }])
    refuse({
      ...current,
      diagnostics: { ...current.diagnostics, episodes: [{ ...episode, firstSample }] },
    });
  const range = current.diagnostics.coverage[0]!;
  for (const invalid of [{ paths: [null] }, { basis: "estimated" }])
    refuse({
      ...current,
      diagnostics: {
        ...current.diagnostics,
        coverage: [{ ...range, coverage: { ...range.coverage, ...invalid } }],
      },
    });
});

test("isFileName, ownedFiles, picks, retainedFrames, and worldRoot admit valid records and return null/false on invalid inputs", (): void => {
  assert.equal(AutoMovieGeometryCaptureRecord.isFileName("frame.png"), true);
  assert.equal(AutoMovieGeometryCaptureRecord.isFileName("sub/frame.png"), false);
  assert.equal(AutoMovieGeometryCaptureRecord.isFileName("../frame.png"), false);
  assert.equal(AutoMovieGeometryCaptureRecord.isFileName(""), false);
  assert.equal(AutoMovieGeometryCaptureRecord.isFileName(42), false);

  assert.deepEqual(
    AutoMovieGeometryCaptureRecord.ownedFiles({
      state: "running",
      files: ["a.png", "b.png"],
    }),
    ["a.png", "b.png"],
  );
  assert.equal(AutoMovieGeometryCaptureRecord.ownedFiles({ state: "running", files: ["../x.png"] }), null);
  assert.equal(AutoMovieGeometryCaptureRecord.ownedFiles(null), null);

  const validPick = [
    {
      point: { u: 0.25, v: 0.75 },
      hits: [
        {
          path: "prop/body",
          opaque: true,
          depth: 2.5,
          point: { x: 1, y: 2, z: 3 },
          surface: {
            path: "prop/body",
            topology: `sha256:${"b".repeat(64)}`,
            corner: 0,
            barycentric: [0.5, 0.25, 0.25],
          },
          attributes: [],
        },
      ],
      skipped: ["ground"],
    },
  ];
  assert.deepEqual(AutoMovieGeometryCaptureRecord.picks(validPick), validPick);
  const hit = validPick[0]!.hits[0]!;
  assert.equal(AutoMovieGeometryCaptureRecord.picks([{
    ...validPick[0], hits: [{ ...hit, surface: { ...hit.surface, topology: "mesh" } }],
  }]), null);
  assert.equal(AutoMovieGeometryCaptureRecord.picks([{ point: { u: "bad", v: 0 }, hits: [], skipped: [] }]), null);
  assert.equal(AutoMovieGeometryCaptureRecord.picks("not-an-array"), null);

  const minimalComplete = {
    state: "complete",
    subject: { name: "rig-b" },
    files: ["still.png"],
    rows: [
      {
        index: 0,
        name: "still",
        sheet: "sheet.png",
        row: 0,
        column: 0,
        label: null,
        selection: { kind: "whole", parts: [] },
        view: "side",
        pass: "colour",
        time: { seconds: 0.5, frame: 12 },
        success: true,
        file: "still.png",
        hash: "h",
        fileSha256: "a".repeat(64),
        backend: null,
        camera: null,
        repeat: null,
        resolved: null,
      },
    ],
  };
  const retained = AutoMovieGeometryCaptureRecord.retainedFrames(minimalComplete);
  assert.ok(retained !== null);
  assert.equal(retained.subject, "rig-b");
  assert.equal(retained.stills.length, 1);
  assert.equal(retained.source.type, "drawn");
  assert.equal(AutoMovieGeometryCaptureRecord.retainedFrames({ state: "running" }), null);

  // Without world-root measurements, worldRoot returns null.
  assert.equal(AutoMovieGeometryCaptureRecord.worldRoot(minimalComplete), null);
  assert.equal(AutoMovieGeometryCaptureRecord.worldRoot(null), null);
});
