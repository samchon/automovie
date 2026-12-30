import type { IAutoMovieProductionCheckDelivery } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

describe("a delivery check", () => {
  const check: IAutoMovieProductionCheckDelivery = {
    id: "delivery",
    title: "The delivery's file and depth guide match",
    scope: "whole movie and recorded control",
    kind: "delivery",
    subject: "walk",
    report: "render-report.json",
    controls: ["depth"],
  };
  const digest = (text: string): string =>
    createHash("sha256").update(text).digest("hex");
  const film: string = digest("film");
  // The second frame of an 8 fps clock, as accumulated by the renderer.
  const authoredSecond: number = 0.12500000000000003;
  const report: AutoMovieCompilerCheckJudging.IDeliveryReport = {
    subject: "walk",
    status: "published",
    video: "film.mp4",
    source: { sha256: film },
    frames: [
      { index: 0, seconds: 0 },
      { index: 1, seconds: authoredSecond },
    ],
    delivery: { expected: { frameCount: 2, frameRate: [8, 1] } },
  };
  const frame: string = digest("depth");
  const channel = {
    pass: "depth",
    convention: { pass: "depth", kind: "linear", ranges: [{ frame: 0, nearMetres: 0, farMetres: 20 }] },
    inputPattern: "frame_%05d.depth.png",
    frameCount: 2,
    sequenceSha256: digest(`${frame}\n${frame}\n`),
    frames: [
      { index: 0, seconds: 0, sha256: frame },
      { index: 1, seconds: authoredSecond, sha256: frame },
    ],
  };
  const record = {
    film: "walk",
    filmSha256: film,
    clock: { frameCount: 2, frameRate: [8, 1], width: 10, height: 6 },
    channels: [channel],
  };
  const controls: AutoMovieCompilerCheckJudging.IDeliveredControls = {
    file: "controls/record.json",
    found: true,
    value: record,
  };

  function judge(
    change: Partial<AutoMovieCompilerCheckJudging.IDeliveryProps> = {},
  ): AutoMovieCompilerCheckJudging.IVerdict {
    return AutoMovieCompilerCheckJudging.delivery({
      check,
      reading: { success: true, report },
      movie: { file: "film.mp4", sha256: film },
      previous: null,
      controls,
      ...change,
    });
  }

  function reporting(
    change: Partial<AutoMovieCompilerCheckJudging.IDeliveryReport>,
  ): Pick<AutoMovieCompilerCheckJudging.IDeliveryProps, "reading"> {
    return { reading: { success: true, report: { ...report, ...change } } };
  }

  test("requires evidence for requested controls even when no record was supplied", () => {
    assert.equal(judge({ controls: null }).state, "unobserved");
    assert.equal(judge({ check: { ...check, controls: [] }, controls: null }).state, "passed");
  });

  test("binds a published movie with its required controls", () => {
    assert.deepEqual(judge(), {
      state: "passed",
      message:
        "Published bytes match film.mp4. The control record for depth matches at controls/record.json. Use its frame digests to verify the image files for transfer.",
      evidence: check.report,
    });
    assert.deepEqual(judge({ check: { ...check, controls: undefined }, controls: null }), {
      state: "passed",
      message: "Published bytes match film.mp4.",
      evidence: check.report,
    });
  });

  test("tells of a report that is absent, damaged or of another subject", () => {
    assert.deepEqual(judge({ reading: { success: false, type: "missing", reason: "" } }), {
      state: "not-run",
      message: "Render walk and inspect its latest report.",
      evidence: check.report,
    });
    assert.deepEqual(
      judge({ reading: { success: false, type: "damaged", reason: "render-report.json is damaged at video" } }),
      {
        state: "unobserved",
        message: "Rerender walk: render-report.json is damaged at video.",
        evidence: check.report,
      },
    );
    assert.equal(judge(reporting({ subject: "run" })).state, "unobserved");
  });

  test("fails an attempt that published nothing and names an earlier movie", () => {
    const blocked = {
      ...reporting({ status: "blocked", video: null, failure: { message: "audit failed" } }),
      movie: null,
    };
    assert.deepEqual(judge({ ...blocked, previous: "film.mp4" }), {
      state: "failed",
      message: "Latest render blocked. audit failed Previous output: film.mp4.",
      evidence: check.report,
    });
    assert.equal(judge(blocked).message, "Latest render blocked. audit failed");
  });

  test("asks for a missing movie, marks replaced bytes stale and names the findings of a published one", () => {
    assert.deepEqual(judge({ movie: { file: "film.mp4", sha256: null } }), {
      state: "unobserved",
      message: "Restore the published movie at film.mp4.",
      evidence: check.report,
    });
    assert.deepEqual(judge({ movie: { file: "film.mp4", sha256: digest("new film") } }), {
      state: "stale",
      message: "The bytes of film.mp4 differ from its published report.",
      evidence: check.report,
    });
    assert.deepEqual(judge(reporting({ findings: ["drawn black (0 s) to 1 s", "lip-sync late"] })), {
      state: "failed",
      message: "film.mp4 is published with 2 findings: drawn black (0 s) to 1 s | lip-sync late",
      evidence: check.report,
    });
    assert.equal(judge(reporting({ findings: [] })).state, "passed");
  });

  test("needs the clock of the movie before it reads the controls", () => {
    for (const change of [
      { frames: [] },
      { frames: [report.frames[1]!, report.frames[0]!] },
      { delivery: null },
      { delivery: { expected: { frameCount: 3, frameRate: [8, 1] } } },
    ] as const)
      assert.deepEqual(judge(reporting(change)), {
        state: "unobserved",
        message: "Rerender walk to record the frame indices and times for its required controls.",
        evidence: check.report,
      });
  });

  test("leaves an absent, incomplete, duplicated, mis-timed or mis-clocked control record unobserved", () => {
    const { frames } = channel;
    for (const [message, value] of [
      ["Render depth to record the subject and film digest.", null],
      ["Render depth to record the subject and film digest.", { ...record, filmSha256: "film" }],
      [
        "Render depth with a control record matching the movie frame count and rate.",
        { ...record, clock: { ...record.clock, frameRate: [2, 1] } },
      ],
      ...[
        [],
        [null],
        [channel, channel],
        [{ ...channel, frames: [] }],
        [{ ...channel, frames: [frames[0]!, { ...frames[1]!, seconds: 0.125 }] }],
        [{ ...channel, frames: [frames[0]!, { ...frames[1]!, sha256: "depth" }] }],
        [{ ...channel, inputPattern: " " }],
        [{ ...channel, convention: { ...channel.convention, pass: "normal" } }],
        [{ ...channel, sequenceSha256: "0".repeat(64) }],
      ].map(
        (channels: unknown): readonly [string, unknown] => [
          "Render a complete control record for depth.",
          { ...record, channels },
        ],
      ),
    ] as readonly (readonly [string, unknown])[])
      assert.deepEqual(judge({ controls: { ...controls, value } }), {
        state: "unobserved",
        message,
        evidence: controls.file,
      });
    assert.deepEqual(judge({ controls: { ...controls, found: false, value: null } }), {
      state: "unobserved",
      message: "Restore the control record for depth at controls/record.json.",
      evidence: controls.file,
    });
    assert.deepEqual(judge({ controls: { ...controls, value: { ...record, filmSha256: "0".repeat(64) } } }), {
      state: "stale",
      message: "The control record is bound to a different film.",
      evidence: controls.file,
    });
  });
});
