import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import { stopFfmpegOnAbort } from "./stopFfmpegOnAbort";

test("either the command's signal or the run's own stops a process, and its other streams stay", async (): Promise<void> => {
  for (const stop of ["command", "run"] as const) {
    const command: AbortController = new AbortController();
    const own: AbortController = new AbortController();
    const seen: AutoMovieHostFfmpeg.IStreams[] = [];
    const stderr = (): void => {};
    const run: AutoMovieHostFfmpeg.IRun = stopFfmpegOnAbort(
      async (binary, args, _accept, output): Promise<string> => {
        seen.push(output!);
        return [binary, ...args].join(" ");
      },
      command.signal,
    );
    assert.equal(await run("ffmpeg", ["-i", "a"], undefined, { stderr, signal: own.signal }), "ffmpeg -i a");
    assert.equal(await run("ffmpeg", []), "ffmpeg");
    const [streamed, plain] = seen;
    assert.equal(streamed!.stderr, stderr);
    assert.deepEqual([streamed!.signal!.aborted, plain!.signal!.aborted], [false, false]);
    (stop === "command" ? command : own).abort();
    assert.deepEqual(
      [streamed!.signal!.aborted, plain!.signal!.aborted],
      [true, stop === "command"],
    );
  }
});
