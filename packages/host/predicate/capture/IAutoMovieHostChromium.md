# src/capture/IAutoMovieHostChromium.ts#IAutoMovieHostChromium.IBrowser.close

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

A structural member of the production's Playwright.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Called on every exit path, but `internal/capture/closeCaptureHost.ts:13-17` and `internal/review/recordReviewPlayback.ts:101-103` let a later or close error replace the earlier one. Repair: report both with the operation's error as `cause`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its failure rejects the operation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/review/recordReviewPlayback.test.ts` asserts a close after a startup error. Repair: add a test through the public name that varies successful and failing closes.

- satisfied: false

# src/capture/IAutoMovieHostChromium.ts#IAutoMovieHostChromium.IBrowser.newPage

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

A structural member of the production's Playwright.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

The page is closed on a failed session, but `internal/capture/openCaptureSession.ts:146-147` lets that close replace the session's error. Repair: report both.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its rejection reaches the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/openCaptureSession.test.ts` opens sessions on new pages. Repair: add a test through the public name that varies successful and refusing pages.

- satisfied: false

# src/capture/IAutoMovieHostChromium.ts#IAutoMovieHostChromium.IBrowser.version

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Read from the launched browser.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The record states the version the browser reports, and the resume identity includes it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/launchCaptureChromium.test.ts` asserts the backend description with the version. Repair: add a test through the public name that varies browser versions.

- satisfied: false

# src/capture/IAutoMovieHostChromium.ts#IAutoMovieHostChromium.IConsoleMessage.text

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Read from the page's console message.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Errors are printed and `info` lines feed progress (`internal/capture/openCaptureSession.ts:97-101`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/openCaptureSession.test.ts` reports the page's last lines. Repair: add a test through the public name that varies message levels and texts.

- satisfied: false

# src/capture/IAutoMovieHostChromium.ts#IAutoMovieHostChromium.IConsoleMessage.type

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Read from the page's console message.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Only `error` and `info` are read; other levels are no finding of the host.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/openCaptureSession.test.ts` reports the page's last lines. Repair: add a test through the public name that varies each level.

- satisfied: false

# src/capture/IAutoMovieHostChromium.ts#IAutoMovieHostChromium.IPageDiagnostics.exposeFunction

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Binds the preparation observer for any subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Raced against the page's failure and released with the page.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/capture/openCaptureSession.ts:115-116` only prints the findings it receives; the capture and render results built on this session do not carry them from here. Repair: collect them into the result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/openCaptureSession.test.ts` covers progress reports. Repair: add a test through the public name that varies pages with and without the member.

- satisfied: false

# src/capture/IAutoMovieHostChromium.ts#IAutoMovieHostChromium.launch

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The production's own Playwright launches; the options come from the plan.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A failed launch holds nothing; a returned browser is owned by the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A launch error is rethrown with the install step unless an executable was named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/launchCaptureChromium.test.ts` uses a fake launcher with several errors. Repair: add a test through the public name that varies launch results.

- satisfied: false
