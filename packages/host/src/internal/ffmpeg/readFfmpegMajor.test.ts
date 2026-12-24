import assert from "node:assert/strict";
import { test } from "vitest";

import { readFfmpegMajor } from "./readFfmpegMajor";

test("readFfmpegMajor reads releases of every packager and takes a snapshot for the newer names", async (): Promise<void> => {
  for (const [version, major] of [
    ["6.1.1-essentials_build-www.gyan.dev", 6],
    ["n7.0.1", 7],
    ["4.4.2-0ubuntu0.22.04.1", 4],
    ["10.0", 10],
    ["N-116023-g8ab1ae0b6c", 7],
  ] as const)
    assert.equal(
      await readFfmpegMajor("ffmpeg", async (_binary, args, _accept, output): Promise<string> => {
        assert.deepEqual(args, ["-version"]);
        output!.stdout!(Buffer.from(`ffmpeg version ${version} Copyright (c) 2000 the FFmpeg developers\n`));
        return "";
      }),
      major,
    );
});
