import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieCliFfmpeg } from "./AutoMovieCliFfmpeg";

describe("AutoMovieCliFfmpeg.resolve", () => {
  test("delegates executable resolution to resolveFfmpeg", () => {
    assert.equal(
      AutoMovieCliFfmpeg.resolve({
        env: {},
        load: (name: "ffmpeg-static"): string => {
          assert.equal(name, "ffmpeg-static");
          return "/static/ffmpeg";
        },
      }),
      "/static/ffmpeg",
    );
  });
});
