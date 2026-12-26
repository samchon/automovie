import type { IAutoMovieResult, IAutoMovieVideoEncodingError } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRenderRelease } from "./IRenderRelease";
import { finishRender } from "./finishRender";

type IResult = IAutoMovieResult<string, IAutoMovieVideoEncodingError, null>;

const finding = (path: string, severity: "error" | "warning"): IAutoMovieVideoEncodingError => ({
  domain: "video-encoding", kind: "draw", severity, path, value: null, expected: "", reason: "", fix: "",
});

/** Releases that write their path down when they run. Those with a cause fail with it. */
const listed = (causes: Readonly<Record<string, unknown>>): { readonly ran: string[]; readonly releases: readonly IRenderRelease[] } => {
  const ran: string[] = [];
  return {
    ran,
    releases: Object.entries(causes).map(([path, cause]): IRenderRelease => ({
      path,
      release: async (): Promise<void> => {
        ran.push(path);
        if (cause !== null) throw cause;
      },
    })),
  };
};

describe("The end of a render", (): void => {
  test("a result passes unchanged when everything is released, each once, in order and after the render", async (): Promise<void> => {
    const { ran, releases } = listed({ stage: null, host: null });
    const result: IResult = { success: true, value: "film.mp4" };
    const finished = await finishRender(async (): Promise<IResult> => {
      assert.deepEqual(ran, []);
      return result;
    }, releases);
    assert.equal(finished, result);
    assert.deepEqual(ran, ["stage", "host"]);
  });

  test("a finished film is kept, and each failed release is a warning behind those of the render", async (): Promise<void> => {
    const cause: Error = new Error("Chromium close timed out");
    const { ran, releases } = listed({ stage: cause, host: "gone", checkpoint: null });
    const drawn: IAutoMovieVideoEncodingError = finding("drawn", "warning");
    const finished = await finishRender(async (): Promise<IResult> => ({ success: true, value: "film.mp4", warnings: [drawn] }), releases);
    assert.deepEqual(ran, ["stage", "host", "checkpoint"]);
    assert.ok(finished.success);
    assert.equal(finished.value, "film.mp4");
    assert.deepEqual(
      finished.warnings?.map(({ kind, path, reason, severity, value }) => ({ kind, path, reason, severity, value })),
      [
        { kind: "draw", path: "drawn", reason: "", severity: "warning", value: null },
        { kind: "cleanup", path: "stage", reason: "Chromium close timed out", severity: "warning", value: cause },
        { kind: "cleanup", path: "host", reason: "gone", severity: "warning", value: "gone" },
      ],
    );
  });

  test("beside a failed render a failed release is an error", async (): Promise<void> => {
    const refused: IAutoMovieVideoEncodingError = finding("refused", "error");
    const { releases } = listed({ host: new Error("Chromium close failed") });
    const finished = await finishRender(async (): Promise<IResult> => ({ success: false, value: null, errors: [refused] }), releases);
    assert.ok(!finished.success);
    assert.equal(finished.value, null);
    assert.deepEqual(finished.errors.map(({ path, severity }) => [path, severity]), [["refused", "error"], ["host", "error"]]);
  });

  test("a render that throws is the cause, alone or before every failed release", async (): Promise<void> => {
    const crash: Error = new Error("Render crashed");
    const close: Error = new Error("Chromium close failed");
    const thrown = async (causes: Readonly<Record<string, unknown>>): Promise<unknown> => {
      const { ran, releases } = listed(causes);
      const error: unknown = await finishRender(async (): Promise<IResult> => { throw crash; }, releases).then(
        (): never => assert.fail("The render did not throw."),
        (reason: unknown): unknown => reason,
      );
      assert.deepEqual(ran, Object.keys(causes));
      return error;
    };
    assert.equal(await thrown({ stage: null, host: null }), crash);
    const both: unknown = await thrown({ stage: null, host: close });
    assert.ok(both instanceof AggregateError);
    assert.equal(both.cause, crash);
    assert.deepEqual(both.errors, [crash, close]);
  });
});
