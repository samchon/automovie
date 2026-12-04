import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { resolveFfmpeg } from "./resolveFfmpeg";

describe("resolveFfmpeg", () => {
  test("uses the trimmed environment override without loading a package", () => {
    assert.equal(
      resolveFfmpeg({
        env: { FFMPEG_PATH: " /opt/ffmpeg " },
        load: () => assert.fail("an explicit executable requires no package"),
      }),
      "/opt/ffmpeg",
    );
  });

  test("loads FFmpeg from the production when no executable is supplied", () => {
    const environments: readonly Readonly<Record<string, string>>[] = [
      {},
      { FFMPEG_PATH: " " },
    ];
    for (const env of environments)
      assert.equal(
        resolveFfmpeg({
          env,
          load: (name: "ffmpeg-static"): string => {
            assert.equal(name, "ffmpeg-static");
            return "/static/ffmpeg";
          },
        }),
        "/static/ffmpeg",
      );
  });

  test("preserves a missing-package error and explains a missing platform binary", () => {
    const missing: Error = new Error("Cannot find module 'ffmpeg-static'");
    assert.throws(
      () =>
        resolveFfmpeg({
          env: {},
          load: () => {
            throw missing;
          },
        }),
      (error: unknown): boolean => error === missing,
    );
    assert.throws(
      () => resolveFfmpeg({ env: {}, load: () => null }),
      /FFMPEG_PATH.*ffmpeg-static/u,
    );
  });
});
