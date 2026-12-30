# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.isFileName

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns validating safe single-folder capture filenames without path separators or parent traversal in `src/internal/capture-journal/isCaptureFileName.ts` without caller-specific rules. Earlier checks passed on valid filenames, subdirectory paths, `../` traversal, empty strings, and non-strings in `src/render/AutoMovieGeometryCaptureRecord.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `isCaptureFileName.ts`; checks `typeof value === "string"` and matches the compiled `CAPTURE_FILE_NAME` regex in one pass with zero allocations.
- Shape construction: Reviewed and inapplicable; string predicate.
- Spatial queries: Reviewed and inapplicable; constant regex check.
- Coupling: Reviewed and applied via shared `CAPTURE_FILE_NAME`.
- Numerical decisions: Reviewed and inapplicable; string validation predicate previously verified in `AutoMovieGeometryCaptureRecord.test.ts`.
- Approximation: Reviewed and inapplicable; exact filename grammar check.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free predicate reusing compiled `CAPTURE_FILE_NAME` (`AutoMovieGeometryCaptureRecord.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.ownedFiles

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading validated locally owned filenames from running or complete capture journals in `src/internal/capture-journal/readOwnedCaptureFiles.ts` without caller-specific rules. Earlier checks passed on valid journals, path-traversal rejections, and `null` inputs in `src/render/AutoMovieGeometryCaptureRecord.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `readOwnedCaptureFiles.ts`; validates every filename with `isCaptureFileName` and returns the input `files` array directly without copying.
- Shape construction: Reviewed and inapplicable; journal record reader.
- Spatial queries: Reviewed and inapplicable; linear array validation.
- Coupling: Reviewed and applied via shared `readCaptureRecordFields`, `readStoredCaptureRecord`, and `isCaptureFileName`.
- Numerical decisions: Reviewed and inapplicable; structural and string validation previously verified in `AutoMovieGeometryCaptureRecord.test.ts`.
- Approximation: Reviewed and inapplicable; exact admission check.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless validator returning the input array by reference with zero copies (`AutoMovieGeometryCaptureRecord.test.ts`). Direct linear scan builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.picks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns validating recorded capture inspection picks in `src/internal/capture-inspection/readCapturePicks.ts` without caller-specific rules. Earlier checks passed on valid hit/surface/skipped records, malformed coordinate types, and non-array inputs in `src/render/AutoMovieGeometryCaptureRecord.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `readCapturePicks.ts`; validates each entry via `isCapturePick` and returns the input array directly with zero copies.
- Shape construction: Reviewed and inapplicable; record validator.
- Spatial queries: Reviewed and inapplicable; sequential validation.
- Coupling: Reviewed and applied via `isCapturePick`.
- Numerical decisions: Reviewed and inapplicable; structural validation previously verified in `AutoMovieGeometryCaptureRecord.test.ts`.
- Approximation: Reviewed and inapplicable; exact record admission.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless validator returning the input array without copying (`AutoMovieGeometryCaptureRecord.test.ts`). Direct scan builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.comparison

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns admitting complete capture rounds with comparable cells, motion trails, and diagnostic audits in `src/internal/capture-stills/readCaptureComparison.ts` without caller-specific rules. Earlier checks passed on valid records preserving `rows`/`diagnostics` identity and refusing malformed clocks, non-monotonic trails, bad `fileSha256`, inverted intervals, and invalid coverage in `src/render/AutoMovieGeometryCaptureRecord.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `readCaptureComparison.ts`; validates only present fields (`revision`, `diagnostics`) and preserves validated `rows` and `diagnostics` references without deep cloning (`currentComparison.rows === current.rows` in `AutoMovieGeometryCaptureRecord.test.ts:116`).
- Shape construction: Reviewed and inapplicable; capture record admission.
- Spatial queries: Reviewed and inapplicable; sequential record validation.
- Coupling: Reviewed and applied via shared `readStoredCaptureRecord`, `readComparisonCell`, and `readAudit`.
- Numerical decisions: Reviewed and applied; validates finite monotone timestamps, non-negative frame ordinals, and ordered intervals cleanly (`AutoMovieGeometryCaptureRecord.test.ts`).
- Approximation: Reviewed and inapplicable; exact structural admission.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless validator preserving caller sub-objects by identity without mutating input (`JSON.stringify(current) === bytes` in `AutoMovieGeometryCaptureRecord.test.ts:126`). Direct validation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.retainedFrames

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns extracting still addresses, file digests, and drawn or video source clocks from complete capture journals in `src/internal/capture-stills/readRetainedCaptureFrames.ts` without caller-specific rules. Earlier checks passed on complete drawn records and unfinished-state `null` rejection in `src/render/AutoMovieGeometryCaptureRecord.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `readRetainedCaptureFrames.ts`; reads only successful addressed rows in a single linear pass and omits `readRetainedVideoClock` when `video` is absent.
- Shape construction: Reviewed and inapplicable; journal projection.
- Spatial queries: Reviewed and inapplicable; linear row scan.
- Coupling: Reviewed and applied via shared `readStoredCaptureRecord`, `isCaptureFileName`, `isRawSha256`, and `readRetainedVideoClock`.
- Numerical decisions: Reviewed and inapplicable; structural field validation previously verified in `AutoMovieGeometryCaptureRecord.test.ts`.
- Approximation: Reviewed and inapplicable; exact record extraction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless single-pass extractor (`AutoMovieGeometryCaptureRecord.test.ts`). Direct extraction builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.describeWorldFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns serializing a canonical world-frame descriptor `{ id, up: "y", metersPerUnit: 1 }` for sealed `worldFrameSha256` digests in `src/internal/capture-stills/describeWorldFrame.ts` without caller-specific rules. Covered by internal capture-stills tests in an earlier engine suite.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `describeWorldFrame.ts`; serializes the three fixed keys via `JSON.stringify({ id, up: "y", metersPerUnit: 1 })` directly.
- Shape construction: Reviewed and inapplicable; canonical JSON descriptor.
- Spatial queries: Reviewed and inapplicable; constant-time serialization.
- Coupling: Reviewed and applied directly to the sealed key order.
- Numerical decisions: Reviewed and applied; previously verified directly for canonical key order and JSON escaping in `src/internal/capture-stills/describeWorldFrame.test.ts` and `AutoMovieGeometryCaptureRecord.test.ts` (earlier result `58/58`).
- Approximation: Reviewed and inapplicable; exact JSON serialization.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless constant-time serializer with zero global, `WeakMap`, input-attached, or argument-passed caches; builds no spatial, loft, winding, or skin index (`describeWorldFrame.ts`).

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.worldRoot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading complete capture records for retained world-root comparisons in `src/internal/capture-stills/readCaptureWorldRoot.ts` without caller-specific rules. Earlier checks passed on refusal cases in `src/render/AutoMovieGeometryCaptureRecord.test.ts` and internal capture-stills tests.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `readCaptureWorldRoot.ts`; reuses `readCaptureComparison` and delegates world-root extraction to `readStoredWorldRoot`.
- Shape construction: Reviewed and inapplicable; capture record admission.
- Spatial queries: Reviewed and inapplicable; sequential validation.
- Coupling: Reviewed and applied via shared `readCaptureComparison` and `readStoredWorldRoot`.
- Numerical decisions: Reviewed and applied; previously verified on both positive admitted world-root records, broken cues, and null refusals in `AutoMovieGeometryCaptureRecord.test.ts` (earlier result `58/58`).
- Approximation: Reviewed and inapplicable; exact record admission.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless validator sharing `readCaptureComparison` with zero global, `WeakMap`, input-attached, or argument-passed caches; builds no spatial, loft, winding, or skin index (`readCaptureWorldRoot.ts`).

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.observe

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading diagnostic observations, coverage, episodes, and unmatched findings with structured `missing`/`unfinished`/`malformed` errors from complete capture rounds in `src/internal/capture-inspection/readCaptureObservation.ts` without caller-specific rules. Earlier checks passed on valid observations preserving `episodes`/`coverage` identity and refusing malformed clocks, reversed trails, bad `fileSha256`, inverted witness intervals, out-of-order `firstSample`, and invalid coverage in `src/render/AutoMovieGeometryCaptureRecord.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `readCaptureObservation.ts`; short-circuits on the first missing, unfinished, or malformed field and returns validated `coverage` and `episodes` arrays by identity (`AutoMovieGeometryCaptureRecord.test.ts:121-122`).
- Shape construction: Reviewed and inapplicable; diagnostic observation admission.
- Spatial queries: Reviewed and inapplicable; linear record scan.
- Coupling: Reviewed and applied via shared `readObservations`, `readCell`, and `readUnmatchedErrors`.
- Numerical decisions: Reviewed and applied; checks monotonic clocks, non-negative frame counts, and ordered intervals cleanly (`AutoMovieGeometryCaptureRecord.test.ts`).
- Approximation: Reviewed and inapplicable; exact structural validation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless validator leaving input records untouched (`JSON.stringify(current) === bytes` in `AutoMovieGeometryCaptureRecord.test.ts:126`). Direct validation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.prepareCoverage

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The root and `src/render/index.ts` export `src/render/AutoMovieGeometryCaptureRecord.ts`. The wrapper calls `observe(record)` once. `src/internal/capture-inspection/readCaptureObservation.ts` admits the rows, coverage, episodes and unmatched entries. `prepareCaptureCoverage.ts` passes ordered observation errors through, then checks subject, selected view and pass, presence and draw status. A later mixed view or pass takes priority over a failed draw. Compiler's `src/internal/check-judging/prepareCapture.ts` consumes the ordered still names, translates settled outcomes or calls the supplied digest evaluator. Geometry performs no file I/O.

The previous episode extent omitted `firstSample`. A sample before both witnesses could pass despite being inside the affected interval. The first confirmed witness could also be hidden by a stronger one outside the selection. The code now includes both observations, the inspected extent and recorded witness intervals. The settlement cases in `src/internal/capture-inspection/prepareCaptureCoverage.test.ts` and Compiler's `judgeCapture.test.ts` need a new run. The earlier six focused cases predate this implementation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: After admission, selection reads at most R rows, stopping at the first mixed view or pass. Settled records request zero stills. Only a clean nonempty selection reads the C coverage entries. The local row array is compacted in place and filenames retain first occurrence. An incomplete digest set reads no episodes or unmatched entries during evaluation.
- Shape construction: Stored draw outcomes, clocks and still identities supply the result. Shape construction, mass aggregation and a second draw would not establish a digest match.
- Spatial queries: The index concerns frame ordinals. For one distinct frame the verdict is scalar. For several, sort and merge complete intersecting pass and fail spans separately. Search takes at most floor(log₂ S) + 1 visits for S positive disjoint spans in each list. A range-by-row control visits up to RC original ranges instead of C, before accounting for sorting and searches. No spatial hierarchy or floating bound is involved.
- Coupling: Only matching occurrence, check and key can supply coverage. Failure dominates a covering pass. After matching stills, a confirmed selected error takes priority over overlap, then touching or unknown unmatched coverage. Within an episode the worst selected confirmed error takes precedence, followed by a selected confirmed first observation. An interval alone requests a retake and never proves endpoint failure.
- Numerical decisions: The half-open frame selection counts distinct ordinals. A second selection has exactly one requested instant even when a framed row and an off-grid row coincide. A covering failure on either form clears the whole second selection and its file demand, even if a successful row came first. In the absence of a covering failure the first matching digest suffices at that instant. No set is needed for a single sample. A complete indexed span requires both endpoints and samples equal to last minus first plus one. Equal seconds alone previously admitted a multi-sample range as a singleton. The new singleton branch requires one sample.
- Approximation: No intermediate off-grid instant is inferred from endpoints. A singleton can cover a framed row at the same second. Framed selection admits only its requested ordinals. The closed episode extent includes the first inspection clock, first witness, last inspected sample and worst witness. Separate witness intervals and uncovered intervals intersect on touching endpoints. Missing uncovered extent remains unresolved.

The 64- and 128-row controls in `src/internal/capture-inspection/prepareCaptureCoverage.test.ts` count index reads and exercise reversed, incomplete, overlapping and mixed-clock ranges. Its duplicate-frame and end-exclusion cases cover distinct samples. Neither those cases nor the Compiler wrapper controls establish current parity with an independent scan over both clocks. Geometry still needs that comparison, especially first-sample overlap, confirmed first witnesses, singleton cardinality and an instant with both row forms. Sorting, early exits and ordered outcomes have no current measurements.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared selection keeps the admitted capture, selected rows, unique files and copied time window. Occurrence, check and key are read during preparation. Repeated digest evaluations reuse those rows and do not rebuild the span lists. They recompute the matching time extent because different stills can succeed. Change the record or query by preparing again. No cross-request cache is present.

The public row getter in `src/internal/capture-inspection/prepareCaptureCoverage.test.ts` observes input access. Its helper cases separately count row and coverage reads on repeated evaluation and stop after the first confirmed error. Compiler's `src/internal/check-judging/judgeCapture.test.ts` compares the prepared and direct outcomes after absent, changed and restored digests and requires zero lookups after a failed draw. Those controls need a current run with ordered findings and record edits. No new commit or consumer check supports a passing status.

- satisfied: false
