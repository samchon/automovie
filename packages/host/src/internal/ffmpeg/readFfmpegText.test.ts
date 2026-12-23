import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readFfmpegText } from "./readFfmpegText";

describe("readFfmpegText", () => {
  test("takes the level out of each line and keeps a log without levels", () => {
    const plain: string = [
      "Input #0, lavfi, from 'color=black':",
      "  Stream #0:0: Video: wrapped_avframe, yuv420p, 16x16",
      "[Parsed_showinfo_0 @ 00000262a097e400] n:   0 pts:      0 pts_time:0",
      "[Parsed_metadata_2 @ 00000262a097f500] lavfi.black_start=0",
      "a title with [info] inside",
    ].join("\r\n");
    const leveled: string = [
      "[info] Input #0, lavfi, from 'color=black':",
      "[info]   Stream #0:0: Video: wrapped_avframe, yuv420p, 16x16",
      "[Parsed_showinfo_0 @ 00000262a097e400] [info] n:   0 pts:      0 pts_time:0",
      "[Parsed_metadata_2 @ 00000262a097f500] [info] lavfi.black_start=0",
      "[warning] a title with [info] inside",
    ].join("\r\n");
    assert.equal(readFfmpegText(leveled), plain);
    assert.equal(readFfmpegText(plain), plain);
  });
});
