# src/ffmpeg/AutoMovieHostFfmpeg.ts#AutoMovieHostFfmpeg.IOutput.stderr

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's consumer of any FFmpeg run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A consumer failure stops the process and rejects after its close.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Receives each text chunk; the run then resolves with the last part, as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/ffmpeg/runFfmpeg.test.ts` streams outputs and fails a consumer. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/ffmpeg/AutoMovieHostFfmpeg.ts#AutoMovieHostFfmpeg.IOutput.stdout

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's consumer of any FFmpeg run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A consumer failure stops the process and rejects after its close.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Receives each binary chunk as written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/ffmpeg/runFfmpeg.test.ts` streams outputs and fails a consumer. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/ffmpeg/AutoMovieHostFfmpeg.ts#AutoMovieHostFfmpeg.ISources.load

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Loads `ffmpeg-static` from the production the caller names.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A missing binary is refused with the way to provide one (`internal/ffmpeg/resolveFfmpeg.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/ffmpeg/openFfmpegPipe.test.ts` uses `resolveFfmpeg` once. Repair: add a test through the public name that varies a binary from the environment, from the package and from neither.

- satisfied: false

# src/ffmpeg/AutoMovieHostFfmpeg.ts#AutoMovieHostFfmpeg.resolve

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Reads only the given environment and loader.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Refuses when neither source supplies a binary.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/ffmpeg/openFfmpegPipe.test.ts` uses `resolveFfmpeg` once. Repair: add a test through the public name that varies both sources and neither.

- satisfied: false

# src/ffmpeg/AutoMovieHostFfmpeg.ts#AutoMovieHostFfmpeg.run

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Runs the given binary and arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/ffmpeg/runFfmpeg.ts` ends a child only on an abort signal or a consumer or input failure, sends `SIGTERM` once without escalation and sets no silence limit, so a hung FFmpeg is held for ever. Repair: add a stated limit and escalate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Without a `stderr` consumer the whole error output is collected without bound (`runFfmpeg.ts`), and `internal/ffmpeg/createFfmpegPipeLog.ts:12` caps at 65536 without a stated origin. Repair: bound the kept text and state both limits.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/ffmpeg/runFfmpeg.test.ts` varies statuses, consumer failure, abort and a missing binary. Repair: add a test through the public name that varies the same plus a hung process.

- satisfied: false
