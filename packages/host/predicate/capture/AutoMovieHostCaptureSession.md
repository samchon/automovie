# src/capture/AutoMovieHostCaptureSession.ts#AutoMovieHostCaptureSession.ICapture.plan

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns the plan; the host passes request and subject (`internal/capture/capturePreparedSession.ts:69-73`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only admission before the folder is opened.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its findings are returned unchanged and its warnings kept (`capturePreparedSession.ts:74-76`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `capturePreparedSession` and the folder, plan and run calls have no host test. Repair: add a test through the public name that varies admitted and refused requests.

- satisfied: false

# src/capture/AutoMovieHostCaptureSession.ts#AutoMovieHostCaptureSession.ICapture.run

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns drawing and publication; the host passes plan, draw and folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Called inside the session's `try`, so the session closes on failure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The record and findings it returns are delivered as they are.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `capturePreparedSession` and the folder, plan and run calls have no host test. Repair: add a test through the public name that varies successful and refused runs.

- satisfied: false

# src/capture/AutoMovieHostCaptureSession.ts#AutoMovieHostCaptureSession.ICaptureFolder.open

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Opens the folder of the given root, round and storage.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Render refuses files the previous capture did not write; the host opens it only after admission.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its refusal reaches the caller unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `capturePreparedSession` and the folder, plan and run calls have no host test. Repair: add a test through the public name that varies fresh, resumed and foreign folders.

- satisfied: false

# src/capture/AutoMovieHostCaptureSession.ts#AutoMovieHostCaptureSession.IDrawSession.open

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Takes the page, props, supersample, backend and timeout of this host.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/capture/openCaptureSession.ts:146-147` awaits `page.close()` before rethrowing, so a close failure replaces the session's error. Repair: report both with the open failure as `cause`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The page's last report and the silence budget are told (`openCaptureSession.ts:143-145`) and the error is rethrown.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/openCaptureSession.test.ts` varies a refusing session, initialization errors and a crashed renderer. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/capture/AutoMovieHostCaptureSession.ts#AutoMovieHostCaptureSession.IOpenProps.sdkIdentity

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's reader of the SDK fingerprint, which the reuse identities include.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only callback. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its rejection reaches the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; No host test passes it through `open`. Repair: add a test through the public name that varies two fingerprints and a rejecting reader.

- satisfied: false

# src/capture/AutoMovieHostCaptureSession.ts#AutoMovieHostCaptureSession.open

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Loads Render, Playwright and Vite from the given production only when opened.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/capture/openCaptureHost.ts:68-70` awaits `page.close()` before rethrowing, so a close failure replaces the launch error. Repair: report both with the launch failure as `cause`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A missing package or browser rejects with its install step.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `openCaptureHost` has no test. Repair: add a test through the public name that varies a missing browser, a missing package and two productions.

- satisfied: false

# src/capture/AutoMovieHostCaptureSession.ts#AutoMovieHostCaptureSession.prototype.capture

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Subject, props and request come from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/capture/capturePreparedSession.ts:106-107` closes the session in `finally`, so a close failure replaces the capture's result or error. Repair: keep the result or error and add the close failure.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Returns Render's record and findings unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `capturePreparedSession` and the folder, plan and run calls have no host test. Repair: add a test through the public name that varies subjects, rounds and a failing close.

- satisfied: false

# src/capture/AutoMovieHostCaptureSession.ts#AutoMovieHostCaptureSession.prototype.close

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Releases what this instance acquired.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/capture/closeCaptureHost.ts:13-17` closes the page in `finally`, so when both closes fail only the page's error is reported. Repair: report both.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A close failure rejects; it is not swallowed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `closeCaptureHost` has no test. Repair: add a test through the public name that varies a failing browser close and a failing page close.

- satisfied: false

# src/capture/AutoMovieHostCaptureSession.ts#AutoMovieHostCaptureSession.prototype.session

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Opens the named subject on the shared page with the given props.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/capture/openCaptureSession.ts:146-147` lets a page close failure replace the initialization error. Repair: report both with the initialization failure as `cause`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Surfaces the page's own initialization error without waiting out the budget.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/openCaptureSession.test.ts` varies progress, refusal, crash and initialization errors. Repair: add a test through the public name that varies the same.

- satisfied: false
