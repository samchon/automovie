# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.isFileName

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the grammar of a file name that a capture record may hold: one name inside the capture's own folder. `src/internal/capture-journal/isCaptureFileName.ts` refuses a separator, a colon, a zero byte, `.` and `..`. The rule reads characters alone and serves any record. Render asks for that one boolean before it touches a path: `claimCaptureFolder.ts` for the names a capture writes, `readCaptureFolderFile.ts` for a name it reads back, both in `src/internal/capture-evidence`, and `src/internal/capture-host/readWorldRootInputs.ts` for each step of an input path. The record readers of this module use the same function. Whether the file exists stays with the callers.

"isFileName, ownedFiles, picks, retainedFrames, and worldRoot admit valid records and return null/false on invalid inputs" in `src/render/AutoMovieGeometryCaptureRecord.test.ts` covers a name, a folder path, a parent path, an empty text and a number. This answer and the next two rest on the source. No case has run on it yet, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The answer is one boolean from the type and one regular expression. No path is resolved.
- Shape construction: Reviewed and inapplicable. The input is text.
- Spatial queries: Reviewed and inapplicable. No position is searched.
- Coupling: Reviewed and inapplicable. One name decides its own answer.
- Numerical decisions: Reviewed and inapplicable. Only characters are compared.
- Approximation: Reviewed and inapplicable. The grammar is exact.

The expression in `CAPTURE_FILE_NAME.ts` is anchored at both ends and reads each character once after a look at the first three, so the work is bounded by the length of the name. Its character class names `/`, `\`, `:` and the zero byte, and the lookahead refuses `.` and `..` alone. The test stage still has to add a backslash, a colon, a zero byte and the two dot names.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The expression is a constant without the flags `g` and `y`, so it has no state between calls. `claimCaptureFolder.ts` tests each claimed name once, `readCaptureFolderFile.ts` tests the one name it reads, and `readWorldRootInputs.ts` tests each step of a path once. A retained answer would cost a lookup of the same text.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.ownedFiles

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading the files that a running or complete capture names as its own. `src/internal/capture-journal/readOwnedCaptureFiles.ts` gives null for any other state and for a list with one unsafe name. Render's `src/internal/capture-evidence/openCaptureFolder.ts` reads the record of the folder it is about to reuse, throws on null and otherwise knows which files it may replace. `src/capture/AutoMovieRenderCaptureRecord.ts` offers the same reading to other hosts. Every file operation stays with the caller.

The public case in `src/render/AutoMovieGeometryCaptureRecord.test.ts` covers a running record, a parent path and null. It reads no complete record through this function, and the test stage has to add one. No case has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller asks for the file names alone. The state and the names are read, and rows, sheets and diagnostics are not.
- Shape construction: Reviewed and inapplicable. The input is a stored record.
- Spatial queries: Reviewed and inapplicable. The names are read in their order.
- Coupling: Reviewed and applied. One unsafe name refuses the whole list, because a folder with an unknown member cannot be cleaned by its record.
- Numerical decisions: Reviewed and inapplicable. No number is read.
- Approximation: Reviewed and inapplicable. The stored names are returned as they are.

`Array.prototype.every` visits F names at most and stops at the first unsafe one. A reader that admitted the whole record first would also visit every row.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`openCaptureFolder.ts` parses the previous record once, calls this function once and copies the names into its own set. It writes the new record only later, so the shared array cannot change under it. Nothing is kept across calls.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.picks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns admitting the stored answer of an inspection pick. `src/internal/capture-inspection/readCapturePicks.ts` checks each entry with `isCapturePick.ts` and each hit with `isCapturePickHit.ts`. Host's `src/internal/review/reviewPublishedFile.ts` passes the `picks` of a drawn row and compares the number of answers with the number of points it asked for. The reader knows no model and no describer: `path`, `describer` and attributes are texts of their owners.

The public case in `src/render/AutoMovieGeometryCaptureRecord.test.ts` covers a full hit, a coordinate that is text and an input that is no list. "admits whatever attributes a hit carries and refuses a malformed one" in `src/internal/capture-inspection/isCapturePick.test.ts` covers attributes and failures. No case has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

`src/internal/capture-inspection/isCapturePick.ts` and `isCapturePickHit.ts` validate a stored pick from the supplied picture, hit order, corners, weights and topology digest. This checks a recorded answer without rendering or tracing a new ray. Extra hit attributes do not excuse a malformed required field. In particular the strings `mesh` and `sha256:trunk` in the earlier capture record and pick fixtures do not supply topology digests. The [existing engine record](https://github.com/samchon/automovie/actions/runs/52928171777/job/163864229312) lists `src/internal/capture-inspection/isCapturePick.test.ts#admits whatever attributes a hit carries and refuses a malformed one` as failed. The available log gives no assertion detail. Fixture compliance and the outcome of that case remain separate from the required validation.

- Requested properties: Reviewed and applied. The caller asks whether the entries can be read, and each field is visited once. The pick itself is not repeated.
- Shape construction: Reviewed and inapplicable. No surface is rebuilt from a stored hit.
- Spatial queries: Reviewed and inapplicable. The hits were found at capture and are only read.
- Coupling: Reviewed and applied. One malformed entry refuses the list, because the answers follow the order of the asked points.
- Numerical decisions: Reviewed and applied. The asked point lies within the picture. Stored depths are compared exactly, with equal depths in path order. A hit has a whole `corner`, a `sha256:` topology and three weights that are not negative and sum to 1 within `4 * Number.EPSILON`. The divisions in `src/internal/mesh-ray-query/castRayHierarchy.ts` and the sum taken by the reader leave at most five units of roundoff, and the limit is eight.
- Approximation: Reviewed and applied. The check is of form and order. Whether the surface was there is for the capture to answer. Two hits of one object at one depth are ordered by triangle, a hit does not store that ordinal, and so their order is not judged.

The work is one visit per stored field. Two fixtures break the contract that Interface states and are refused now: the public case passes "mesh" as a topology, and `isCapturePick.test.ts` passes "sha256:trunk". The test stage has to correct them and to add hits in the wrong order, a tie by path, a fractional corner, weights that miss 1 and a point outside the picture.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Host reads the picks of its one drawn row once and copies the points it publishes. The caller's own array comes back without a copy, and nothing is kept, so an edited record is judged afresh.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.comparison

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading a complete capture round whose cells can be compared. `src/internal/capture-stills/readCaptureComparison.ts` admits the file names, each cell with its motion trails, an optional revision and an optional audit. Render's `src/internal/capture-evidence/openCaptureFolder.ts` reads the round it compares against and throws on null. `src/capture/AutoMovieRenderCaptureRecord.ts` offers it to other hosts, and `worldRoot` of this module builds on it. Which rounds are compared is the callers' decision.

"checks capture time against its cell address and retained clock" in `src/render/AutoMovieGeometryCaptureRecord.test.ts` covers a full record and its refusals. No case has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Each row is read once. The audit and the revision are read only where the record states them.
- Shape construction: Reviewed and inapplicable. A stored trail holds positions and is not drawn again.
- Spatial queries: Reviewed and inapplicable. Rows and samples are read in their order.
- Coupling: Reviewed and applied. The clock of a trail sample must agree with the time beside it, and the times of a trail must not run backwards or start before zero. One bad row refuses the record.
- Numerical decisions: Reviewed and applied. Times are compared as stored. Frame and entry ordinals must be whole and not negative. JSON holds no infinite number, so only type and order are checked.
- Approximation: Reviewed and inapplicable. No value is estimated or rounded.

`readCaptureValues.ts` ends at the first refused row. `src/internal/capture-stills/readCaptureMotionTrails.test.ts` holds "checks the entry and the projection", "refuses a clock that disagrees with its time or runs backwards" and "refuses an empty list, a malformed trail or mismatched positions". "historical stills carry no implied identities and malformed placement evidence cannot join" in `readCaptureComparison.test.ts` covers older records. The test stage has to add a trail that starts before second zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Rows and audit come back as the caller's own objects where every value is stored as it is read, and `readCaptureValues.ts` copies an array only from the first changed item on. `openCaptureFolder.ts` reads the compared round once and holds the result for the whole capture. `worldRoot` returns the rows of the one comparison it makes, so no consumer reads them twice. Nothing is kept across calls. "returns the stored rows themselves when every clock is stored as read" in `readCaptureMotionTrails.test.ts` states the identity.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.retainedFrames

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading the still addresses, the file digests and the source clock of a complete capture. `src/internal/capture-stills/readRetainedCaptureFrames.ts` gives them for a drawn subject and for a decoded video. The record is headless and no rule names a subject. Host's `src/internal/capture/readCaptureRetainedFrames.ts` checks the digest of the record first, compares the subject and matches stills and clock with its request. Every file stays with Host.

The public case in `src/render/AutoMovieGeometryCaptureRecord.test.ts` covers one drawn record and a running one. No case has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller asks for addresses and a clock, so sheets and diagnostics stay unread. A video clock is read only where the record states a video.
- Shape construction: Reviewed and inapplicable. No picture is drawn or decoded.
- Spatial queries: Reviewed and inapplicable. The rows are read once in their order.
- Coupling: Reviewed and applied. A row with an unusable file keeps its address with a null file, so a second row cannot qualify that frame in its place.
- Numerical decisions: Reviewed and applied. `src/internal/capture-clock/readRetainedVideoClock.ts` accepts whole ticks alone, refuses a repeated frame and keeps the exact ratio of the time base.
- Approximation: Reviewed and inapplicable. Stored values are returned as they are.

The work is one visit per row and per clock entry. The test stage has to add a video, an unusable file beside its address and a digest with uppercase digits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Host calls the function once for a record and looks up every requested frame in that result. The clock is a map by native frame index, so a lookup reads no list again. Each call builds its own list and keeps nothing.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.describeWorldFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the text of a world frame that a sealed record digests: its name, the upward axis y and one metre per unit. `src/internal/capture-stills/describeWorldFrame.ts` writes it for any name. Host's `src/internal/capture/sealWorldRoot.ts` passes the frame of its query and computes the digest.

"writes a world frame as the text that stored records hash" in `src/internal/capture-stills/describeWorldFrame.test.ts` covers the text. It has not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One text is asked for and one `JSON.stringify` of three members gives it.
- Shape construction: Reviewed and inapplicable. A frame has no shape.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and applied. The order of the three members is part of the sealed text, so it is written out in one place.
- Numerical decisions: Reviewed and inapplicable. The only number is the constant 1.
- Approximation: Reviewed and inapplicable. The text is exact.

The cited case compares the whole text for a plain name and for one with quotation marks. A name with a letter outside ASCII has no case. It belongs beside the digest in Host.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`sealWorldRoot.ts` asks once per sealed record. The function keeps nothing, and equal names give equal text, so a restored name gives the first digest again.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.worldRoot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading a complete capture as one side of a world root comparison. `src/internal/capture-stills/readCaptureWorldRoot.ts` reads the comparison and passes it to `readStoredWorldRoot.ts`, which adds the subject, its frame rate and duration, the sealed source and the played cue. Render's `src/internal/capture-host/admitWorldRootSide.ts` calls it after the digest of the record agrees, and judges the two sides itself. Role, entity and cue kind are texts, and no rule names one of them.

"checks capture time against its cell address and retained clock" in `src/render/AutoMovieGeometryCaptureRecord.test.ts` reads a full side and refuses a broken cue. The second case there refuses a record without measurements. No case has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller asks for rows, files, subject, source and cue. The comparison is read once for all of them.
- Shape construction: Reviewed and inapplicable. No body is posed.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and applied. A cue or a source that the record states must be whole, or the side is refused. An absent one is no fault.
- Numerical decisions: Reviewed and applied. Frame rate and duration must be greater than zero. The entry of a cue is a whole number that is not negative, by the shared `isCount.ts`.
- Approximation: Reviewed and inapplicable. Stored values are returned as they are.

`src/internal/capture-stills/readStoredWorldRoot.test.ts` holds "copies exactly the cue's own fields", "refuses each broken field", "admits a subject with its optional source and cue" and "refuses a stated but broken source or cue, a video or a bad subject".

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`admitWorldRootSide.ts` reads each of its two sides once and passes the admitted record on. Rows and files stay the caller's own arrays, and the cue is a new record with its own fields alone. Nothing is kept across calls.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.observe

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading the diagnostic evidence of a complete round, or the reason why it cannot be read. `src/internal/capture-inspection/readCaptureObservation.ts` tells a missing, an unfinished and a malformed record apart, and names the field. `prepareCoverage` of this module reads the record with it for the capture checks of Compiler and Host. Render's `src/capture/AutoMovieRenderCaptureRecord.ts` offers it to other hosts. Checks and keys are texts, so the reader serves any check. Scope and digests are for the consumer to verify.

"checks capture time against its cell address and retained clock" in `src/render/AutoMovieGeometryCaptureRecord.test.ts` covers a full record and malformed ones. No case has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The first fault ends the reading, in the order subject, rows, diagnostics, cells and comparison. The audit counters stay unread, because the caller does not ask for them.
- Shape construction: Reviewed and inapplicable. No subject is built.
- Spatial queries: Reviewed and inapplicable. Entries are read in their order.
- Coupling: Reviewed and applied. The first sample of an episode must be no later than its last one, and a witness interval must not end before it starts.
- Numerical decisions: Reviewed and applied. Clocks are compared as stored, by type and order.
- Approximation: Reviewed and inapplicable. No value is estimated.

The work is one visit per row, coverage entry, episode and compared finding. The public case asserts the cause "malformed" alone. The test stage has to add each cause and the path of each fault.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Coverage and episodes come back as the caller's own arrays. A caller with several questions about one check uses `prepareCoverage`, which observes the record once and answers from the result. Host asks one question per check, and each check is a request of its own, so the reader keeps nothing between them. "reads the capture rows once for each of %i independent checks" in `packages/host/src/internal/production/check/inspectProductionCheckCapture.test.ts` counts that, and has not run on the present source.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.prepareCoverage

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns selecting the drawn cells that answer one diagnostic question and judging them once their still digests are known. Compiler's `src/internal/check-judging/prepareCapture.ts` passes the record and the authored check, forwards the ordered still names and turns the outcome into a verdict. Host's `src/internal/production/check/inspectProductionCheckCapture.ts` digests exactly those stills and asks for the verdict. Subject, occurrence, view, pass, check and key are parameters, and no rule names a particular check. Geometry performs no file access.

The settlement cases in `src/internal/capture-inspection/prepareCaptureCoverage.test.ts` and Compiler's `src/internal/check-judging/judgeCapture.test.ts` cover the outcomes. No case has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Selection reads at most R rows and stops at the first mixed view or pass. A settled record requests zero stills. Only a clean selection with a row reads the C coverage entries. An incomplete set of digests reads no episode and no unmatched entry.
- Shape construction: Reviewed and inapplicable. Stored draw outcomes, clocks and digests supply the result.
- Spatial queries: Reviewed and applied to frame ordinals. One distinct frame needs a scalar verdict alone. For several, the passing and the failing spans are sorted and merged separately, and a search visits at most floor(log2 S) + 1 of S disjoint spans. A scan of every range for every row reads RC ranges in place of C.
- Coupling: Reviewed and applied. Only the matching occurrence, check and key supply coverage, and a failure outweighs a pass. After the stills match, a confirmed error within the selection comes before an overlap, and an overlap before unmatched coverage. Within an episode the worst confirmed observation comes first, then the first one. An interval alone asks for a retake and proves no failure.
- Numerical decisions: Reviewed and applied. The frame selection is half open and counts distinct ordinals. A selection by second is one instant, even where a framed and an unframed row share it, and a failure on either form clears it. An indexed span needs both ends and as many samples as frames. A span by second needs one sample.
- Approximation: Reviewed and applied. No instant between two samples is inferred. The extent of an episode holds its first inspected sample, both witnesses and the last sample, and closed intervals meet at a shared end. An unknown extent stays unresolved.

The cases with 64 and 128 rows in `prepareCaptureCoverage.test.ts` count index reads over reversed, incomplete, overlapping and mixed ranges. The test stage has to compare the selection with an independent scan over both clocks, with an overlap before the first witness, a confirmed first witness, a span by second with several samples and an instant with both forms of row.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation observes the record once and keeps the admitted capture, the selected rows, their distinct files and a copy of the time window. Compiler keeps it while Host digests the stills. A repeated evaluation reuses those rows and builds no span list again. It recomputes the matching extent, because other stills can succeed. A changed record or query needs a new preparation. No cache spans requests.

- satisfied: true
