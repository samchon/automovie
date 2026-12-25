# src/capture/AutoMovieHostCapture.ts#AutoMovieHostCapture.IInput.recorded

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

A caller's callback; it carries the record path and bytes of this call only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Called after the record is published (`internal/capture/captureProduction.ts:259-262`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Hands over the exact record text that was written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test passes `recorded` through `capture`; `captureProduction` has no test. Repair: add a public capture test with an observer of the record bytes.

- satisfied: false

# src/capture/AutoMovieHostCapture.ts#AutoMovieHostCapture.IRetainedProjectionKeys.recordedProjectionKey

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns the key; the host only compares it (`internal/capture/readCaptureRetainedFrames.ts:96`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only lookup. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A `null` or different key is reported as no matching still, never as a match.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/readCaptureRetainedFrames.test.ts` selects drawn stills by projection key. Repair: add a test through the public name that varies cameras with and without a key.

- satisfied: false

# src/capture/AutoMovieHostCapture.ts#AutoMovieHostCapture.IRetainedRequestGrammar.formatPlanInspection

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns the request grammar; the host writes nothing of its own (`readCaptureRetainedFrames.ts:177`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its pairs are reported as the inspection that changed a still's pixels.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/readCaptureRetainedFrames.test.ts` asserts the named inspection. Repair: add a test through the public name that varies requests with and without inspection keys.

- satisfied: false

# src/capture/AutoMovieHostCapture.ts#AutoMovieHostCapture.IRetainedRequestGrammar.parsePlanRequest

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns the grammar (`readCaptureRetainedFrames.ts:173`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A request it refuses rejects the lookup, as `readRetainedFrames` documents.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/readCaptureRetainedFrames.test.ts` refuses changed and incomplete records. Repair: add a test through the public name that varies readable and unreadable requests.

- satisfied: false

# src/capture/AutoMovieHostCapture.ts#AutoMovieHostCapture.capture

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Root, environment, request and source come from the caller; Render is loaded from the production; the resume identity digests plan, revision, changed files, props, backend and SDK.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/capture/captureProduction.ts` now calls `sealWorldRoot` inside `try` so `host.close()` runs on seal failure, `captureProduction.ts`, `openCaptureHost.ts` and `capturePreparedSession.ts` report both errors with the operation error as `cause` when cleanup also fails, and `sealWorldRoot.ts` publishes `world-root.json` via a sibling staging folder and `rename`. No interrupt handler removes draw-page files yet. Repair: add interrupt cleanup for the draw page.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Compiler preparation findings from the draw page reach only stderr (`internal/capture/openCaptureSession.ts:115-116`); this path attaches none to the returned result. Repair: collect them and return them as warnings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`src/capture/AutoMovieHostCapture.test.ts` calls `AutoMovieHostCapture.capture` on Windows for `sealWorldRoot` failure (verifying `host.close()`) and dual seal+close failure; full drawn-subject and video-file public capture tests remain. Repair: add public tests that capture a drawn subject and a video file.

- satisfied: false

# src/capture/AutoMovieHostCapture.ts#AutoMovieHostCapture.launchChromium

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Launches the given Chromium with the given backend and environment.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

On a launch failure nothing is held; on success the caller owns the returned browser.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Refuses a named executable that is no file and tells how to install a missing browser (`internal/capture/launchCaptureChromium.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/launchCaptureChromium.test.ts` varies GPU and software backends, launch errors and a bad executable. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/capture/AutoMovieHostCapture.ts#AutoMovieHostCapture.planChromiumLaunch

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Decided by the backend and environment.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure plan. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Names the backend the record will state; invents no executable when the environment names none.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls the planner; `internal/capture/launchCaptureChromium.test.ts` reaches it indirectly. Repair: add a public test over each backend with and without `CHROME_PATH`.

- satisfied: false

# src/capture/AutoMovieHostCapture.ts#AutoMovieHostCapture.readRetainedFrames

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Reads the record and root the caller names, with the production's Render.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Reads files one after another; publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/capture/readCaptureRetainedFrames.ts:33-43` does not require whole frame numbers (`NaN` and fractions pass) and does not bound the range, so a huge range builds an unbounded result. Repair: require safe integers and state a range limit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/readCaptureRetainedFrames.test.ts` varies empty ranges, 300 frames, damaged and foreign records. Repair: add a test through the public name that varies the same plus non-integer and huge ranges.

- satisfied: false

# src/capture/AutoMovieHostCapture.ts#AutoMovieHostCapture.readVideoProbe

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Parses the given log text.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure parse. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/capture/readCaptureVideoProbe.ts:32-42` falls back to FFmpeg's `tbr` guess as `fps` and `IVideoProbe.fps` does not say which was read. Repair: refuse, or mark the rate as a guess in the returned value.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/readCaptureVideoProbe.test.ts` varies rasters, codec tags, the rate fallbacks and missing facts. Repair: add a test through the public name that varies the same.

- satisfied: false
