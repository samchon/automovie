# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderProps.observe

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's observer of any render.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A synchronous callback. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/render/renderProduction.ts:79-94` does not pass it to a draft, so a draft reports nothing to it without saying so. Repair: forward draft activity or document the exclusion.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; No test passes it to `render`. Repair: add a test through the public name that varies film and draft renders.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoDelivery.auditContent

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns the audit; the host passes decoded evidence and thresholds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure audit. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its result is stored and its findings listed unchanged (`internal/render/renderVideoImplementation.ts:725-733`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/renderVideoImplementation.test.ts` covers audit findings through fakes. Repair: add a test through the public name that varies passing and failing audits.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoDelivery.compareEncodedPresentation

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns the comparison.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure comparison. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Every difference is a finding (`internal/delivery/auditDeliveryFormat.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/delivery/auditDeliveryFormat.test.ts` compares formats. Repair: add a test through the public name that varies conforming and differing files.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoDelivery.orderPresentation

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns the order from spec, clock and sound count.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The order is what the file is compared with.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/delivery/auditDeliveryFormat.test.ts` orders formats. Repair: add a test through the public name that varies specs and sound counts.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoDraw.renderDrawnVideo

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns drawing and encoding instructions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Draws into this attempt's scratch and staging, which are released.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its errors and warnings reach the result and report unchanged (`renderVideoImplementation.ts:587-619`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/renderVideoImplementation.test.ts` covers partial, refused and complete draws. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoInput.observe

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's observer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

No activity reaches it after the attempt stops accepting (`renderVideoImplementation.ts:128-129`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Receives each receipt with its frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/renderVideoImplementation.test.ts` asserts requested and acknowledged frames. Repair: add a test through the public name that varies stopped and complete draws.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoInputHost.session

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's draw host opens the given subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/render/renderVideoImplementation.ts:202-207` combines a mount failure with a close failure in an `AggregateError` without `cause`. Repair: set the mount failure as `cause`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A mount failure is reported as `delivery.mount`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/renderVideoImplementation.test.ts` opens fake sessions. Repair: add a test through the public name that varies opening, refusing and late failures.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoProfilePolicy.compareAacProfile

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns the AAC profile.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure comparison. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Each differing field is listed as a finding (`internal/delivery/auditDeliveryProfile.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/delivery/auditDeliveryProfile.test.ts` covers profiles. Repair: add a test through the public name that varies conforming and differing tracks.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoProfilePolicy.compareVideoProfile

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render owns the video profile.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure comparison. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Each differing field is listed as a finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/delivery/auditDeliveryProfile.test.ts` covers profiles. Repair: add a test through the public name that varies rasters, rates and colours.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoProfilePolicy.resolveVideoProfile

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Resolved from the authored raster and rate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The resolved profile is what the file is compared with.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/delivery/auditDeliveryProfile.test.ts` covers profiles. Repair: add a test through the public name that varies rasters and rates.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoReleasePolicy.isBlockingInspectionFinding

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render decides which findings block.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure predicate. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The host lists what it says and keeps the film.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/listReleaseFindings.test.ts` and `internal/doctor/inspectDoctorScene.test.ts` use it. Repair: add a test through the public name that varies errors and warnings.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoReleasePolicy.isUnresolvedRequiredCoverage

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Render decides which coverage is required.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure predicate. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Unresolved required coverage is listed as a finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/listReleaseFindings.test.ts` and `internal/doctor/inspectDoctorScene.test.ts` use it. Repair: add a test through the public name that varies covered and uncovered rows.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoSession.close

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Closes the given session.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Called on every exit of an attempt; a failure is added as a cleanup finding without replacing the result (`renderVideoImplementation.ts:901-949`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The cleanup finding names `delivery.session.close`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/renderVideoImplementation.test.ts` keeps the result or the refusal when close fails. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoSession.depth

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

A measurement of the picture given by the call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/render/openRenderCheckpoint.ts:304-309` always defines `depth` and throws when the wrapped session has none, so with a checkpoint such a session fails instead of keeping the single-picture range that `packages/render/src/internal/video-rendering/measureControlDepth.ts:31` gives without one. Repair: define it only when the session does.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/openRenderCheckpoint.test.ts` covers the wrapper. Repair: add a test through the public name that varies sessions with and without `depth`, with and without a checkpoint.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoSession.flow

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Measured between the two given seconds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A kept flow is written with a staged file and rename (`openRenderCheckpoint.ts:341-348`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A damaged kept flow is set aside, reported and measured again.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/openRenderCheckpoint.test.ts` keeps and reuses flows. Repair: add a test through the public name that varies kept, damaged and new flows.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.IRenderVideoSession.frame

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Draws the given second and passes of any subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Kept frames are staged and renamed (`openRenderCheckpoint.ts:285-299`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Unexpected passes or raster are refused; a damaged kept frame is set aside, reported and drawn again.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/openRenderCheckpoint.test.ts` and `internal/render/renderVideoImplementation.test.ts` draw frames. Repair: add a test through the public name that varies passes, rasters and damaged files.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.render

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Options, root and environment come from the caller; the checkpoint identity covers files, browser bytes, machine, module, backend and SDK.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/render/renderProduction.ts:204-219` closes the host and removes checkpoints inside `finally` without catching, so a browser close failure replaces the published result or the render's error; `renderVideo`'s report overwrite applies too, and no interrupt is handled. Repair: add close and removal failures to the result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`renderProduction.ts:59-66` drops requested `tracks` and `flow` without `passes` with only a printed line; the returned result has no warning. Repair: return it as a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls `render` or `renderProduction`. Repair: add public tests for a film, a layer, a draft and a failing close.

- satisfied: false

# src/render/AutoMovieHostRender.ts#AutoMovieHostRender.renderVideo

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Renders the given subject with the given delivery; other owners' findings come from their packages.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A failed attempt renames its failure report over the earlier one while the earlier film stays (`internal/render/renderVideoImplementation.ts:339-341`), so the film loses its report although `:76-79` says both come from one attempt; no interrupt is handled, leaving `.render-*` and `frames-*`. Repair: keep the published report and write the failure beside it, and accept an abort signal.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The film is published with every audit finding as a warning; a failed attempt returns its errors and report.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/render/renderVideoImplementation.test.ts` varies failures, cleanup, checkpoints, guides, layers and declared deliveries on the implementation. Repair: add a test through the public name that varies the same through `renderVideo`.

- satisfied: false
