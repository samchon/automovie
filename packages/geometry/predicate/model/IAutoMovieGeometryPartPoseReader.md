# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.pose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[pose](../../src/model/IAutoMovieGeometryPartPoseReader.ts) evaluates the requested ports and control values in [preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts). A hinge port and a gated follower need different ancestors. Valid outputs can survive unrelated missing names. Kinematics owns time progression.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only requested coordinates and port frames need evaluation. Require zero collision shape, web mesh and drive-load builds. A separate solids call establishes the positive control.
- Shape construction: A stationary branch copies its rest port. A moving branch composes its link and local port. Compare both with direct rigid transforms across an edit and undo.
- Spatial queries: The ancestor walk follows joint names. It does not search the posed surface, prune candidates or infer contact.
- Coupling: A supplied prior state is evaluated first. Its findings gain a `from` prefix before current errors. Active laws include selected leaders and required gate dependencies. The latch reads prior coordinates when supplied.
- Numerical decisions: Compare requested values, frame orientations and ordered diagnostics for out-of-range prior and current inputs. A table clamp follows the channel limits and is separate from a geometric tolerance.
- Approximation: The table interpolation belongs to the declared law. Compare final frames at knots, between knots and across a latch transition with independent forward composition.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L278) compares the hinge at 0, 45 and 0 degrees with fresh readers. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader retains plans and rest frames. Moving links share a per-pose map. A retained frame also requires an identical posed parent and local coordinate, so changing an unrelated branch does not invalidate it. For P ports on one moving chain of L links expect L evaluations instead of P times L. [preparePartReader.test.ts](../../src/internal/part-model/preparePartReader.test.ts) describes active-law and prior-latch controls. Geometry lacks a measured comparison including invalid ports.

- satisfied: false

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.linkFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[linkFrame](../../src/model/IAutoMovieGeometryPartPoseReader.ts) returns the value of the same reader's `linkFrameResult` in [preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts). A missing link gives null. Consumers needing diagnostics use the result-bearing method.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A frame-only query requests neither ports outside the chain nor solids, mass or webs. Count one positive evaluation on a moving chain.
- Shape construction: Rest frames and joint transforms determine the result. The returned translation, rotation and scale are copies, so changing them must not change a later frame.
- Spatial queries: Named link lookup has no geometric search. Compare the root and a descendant of two moving joints against explicit composition.
- Coupling: The same backward law selection drives both methods. Supplied coordinates still require per-query validation and evaluation.
- Numerical decisions: No additional numerical branch is introduced by extracting the value. Require agreement with the typed method for missing links, invalid coordinates and partially usable frames.
- Approximation: The accessor adds no fit. Compare transformed basis vectors and the origin against a direct chain after reversing travel.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L278) covers the public reader. [preparePartReader.test.ts](../../src/internal/part-model/preparePartReader.test.ts) describes missing links and mixed valid requests. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both methods use the retained plan for each distinct link. For N alternating probes on D links the ancestor target set is built D times instead of N. Geometry needs first and repeated counts, plus a fresh comparison when the compiled model changes.

- satisfied: false

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.linkFrameResult

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[linkFrameResult](../../src/model/IAutoMovieGeometryPartPoseReader.ts) finds a link in the compiled frame table and returns its posed transform with findings from [preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts). The unknown-link path reports a reference at `link` before coordinate work.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A missing link needs zero plan builds. A new valid link selects a plan once. No collision or inertia product is needed for either answer.
- Shape construction: The result is composed from the ancestor chain. An unmoved branch can use the rest frame. There is no mesh extraction.
- Spatial queries: The own-key test and parent chain select the frame. No spatial bounds or surface witness enter this query.
- Coupling: A link probe disables forward propagation into commanded neighbors and omits latch history. This allows the backward law plan to depend on the link alone. Coordinates remain local to each query.
- Numerical decisions: Compare reference and range findings in order, then compare the frame with explicit ancestor transforms. A valid name spelled like a prototype key needs the same own-key treatment.
- Approximation: The declared motion laws still set the interpolation. Count missed knots and compare position, basis and scale where several axes move together.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L278) uses a prepared hinge. [preparePartReader.test.ts](../../src/internal/part-model/preparePartReader.test.ts) exercises the typed missing-link result. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`linkPlans` holds ancestor targets and law indices for this reader. Per-call coordinates and evaluated frames remain fresh. Geometry needs repeated changed values, an intervening invalid probe and undo with one plan per valid link and zero plans for misses.

- satisfied: false

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.solids

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The compound form path used to request mass while sampling collision shapes. [prepareFormedSolids.ts](../../src/internal/part-model/prepareFormedSolids.ts) now calls [sampleRigForm.ts](../../src/internal/part-model/sampleRigForm.ts) and retains successful and failed samples separately from the mass-producing path.

[preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts) resolves requested coordinates and returns model-space collision shapes beside coordinate and form findings. [prepareFormedSolids.ts](../../src/internal/part-model/prepareFormedSolids.ts) keeps stored solids at the rest value and evaluates changing forms at other values. A drawing-only replacement has no solid to move. A root shape needs no link transform. A moving descendant uses its posed link relative to rest. [prepareFormedSolids.test.ts](../../src/internal/part-model/prepareFormedSolids.test.ts) compares both root and mirrored shapes. The earlier 108-case selection predates the current demand changes.

[solids](../../src/model/IAutoMovieGeometryPartPoseReader.ts) and the [public case](../../src/model/AutoMovieGeometryModel.test.ts#L278) have no current run. Earlier observations apply only to the revisions cited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Preparation starts on the first solids call. Previously every declared form registered a channel even when none of its replacements had solids. The reader now registers a target only when a retained form asks for its rest channel and excludes empty solid entries from ancestor plans. Pose-only reads, drawing-only forms and rest samples should perform zero solid builds. A new non-rest sample supplies the positive control.
- Shape construction: [sampleRigForm.ts](../../src/internal/part-model/sampleRigForm.ts) produces the shapes for one sample. Placement assigns them in replacement order, with any excess on the last part. Stored rest geometry and unchanged link frames are reused. No drive mass aggregation is requested.
- Spatial queries: The output supplies later collision queries. There is no candidate search or contact witness to prune here.
- Coupling: Coordinate laws precede form selection and link placement. [ModelIssues.ts](../../src/internal/model-runtime/ModelIssues.ts) records each distinct form finding once per question. A retained failed sample must still report on the next question.
- Numerical decisions: [AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts) compares 0, 45 and 0 degrees with fresh readers. [prepareFormedSolids.test.ts](../../src/internal/part-model/prepareFormedSolids.test.ts) specifies transforms within 1e-12 and a collapsed intermediate extrusion. No exact predicate selects a retained sample.
- Approximation: A sample uses the declared interpolation and the link's rigid delta. Check transformed hull points, rotation and shape size after composition against independent direct evaluation. Array identity alone cannot establish accuracy.

[prepareFormedSolids.test.ts](../../src/internal/part-model/prepareFormedSolids.test.ts) expects no shape read at rest, one on the first quarter sample and none on repeat. A failed midpoint must give the same ordered findings after reuse, eviction and release. Geometry has no current observed result for those controls or an independent count of channels and prepared ancestors for an empty replacement.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareFormSamples.ts](../../src/internal/part-model/prepareFormSamples.ts) retains up to 64 clamped samples per prepared form, including placements and findings. For D distinct non-rest values without eviction, repeated questions need D evaluations instead of one per probe. Refreshing a hit changes eviction order. The callable's `clear()` releases samples. [preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts) retains the latest moving frame per link, its inverse rest frame and the last transformed shapes per non-root entry. A placement is reusable only when both its input array and its link frame are unchanged. On an unrelated joint edit the affected branch may move while the unchanged branch needs zero new placements. Each question still reads the sample for its findings. [poseModel.ts](../../src/internal/model-runtime/poseModel.ts) also uses this form reader. Compare both consumers after value changes, undo and eviction with fresh readers. The current work bounds and independent consumer checks are pending.

[prepareRigFormEvaluator.ts](../../src/internal/part-model/prepareRigFormEvaluator.ts) serves the link-level consumer. One probe reads each distinct active channel once. For Q probes of F forms with Dᵢ distinct clamped values per form and no eviction, at most the sum of Dᵢ form builds is needed instead of Q times F. A failed sample appends an invalid hull sentinel in that evaluator and reports its findings again on a hit. Compare the [sentinel and eviction cases](../../src/internal/part-model/assemblePartModel.test.ts#L4414) and the prepared part reader separately. Their failure representations differ.

- satisfied: false

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.webs

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[webs](../../src/model/IAutoMovieGeometryPartPoseReader.ts) evaluates web meshes in [preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts) using [preparePartWebMesh.ts](../../src/internal/part-model/preparePartWebMesh.ts) and publishes strip notifications after all snapshots are complete. A callback can ask the same reader for another pose without changing the result under construction.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Coordinate validation still runs for an empty web list. No web mesh, shape or mass build is needed then. The first nonempty call initializes the strips.
- Shape construction: A changed carrier updates only its anchors and the incident strips. The snapshot copies the published arrays on change. Sparse arithmetic does not remove that full output copy.
- Spatial queries: The link-to-anchor and link-to-strip tables express adjacency. No nearest neighbor is involved. Compare connectivity and normals by original strip ordinal.
- Coupling: A generation stamp deduplicates shared strips. Overlapping link updates are sorted by strip before notification. The outer call queues web ids and ordinals until all meshes are available.
- Numerical decisions: Transform equality distinguishes signed zero. Test repeated callbacks, a nested pose read and a return to rest against a separate full rebuild. Compare ordered updates as well as positions and findings.
- Approximation: The declared anchor interpolation is retained. Compare every normal and point including the stationary side of an edited strip. A matching callback count alone cannot bound surface error.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L278) covers the empty case. The sparse and reentrant paths require additional observations. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[preparePartWebMesh.test.ts](../../src/internal/part-model/preparePartWebMesh.test.ts) describes 16 and 32 rows with one carrier moving. The expected work is four anchor transformations and strips 2 and 3, then no strip writes on repeat. Geometry needs counts for a nested callback, disjoint edits and undo including snapshot storage.

- satisfied: false

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.driveInertia

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[driveInertia](../../src/model/IAutoMovieGeometryPartPoseReader.ts) returns a static load for the subtree driven by a public joint control in [preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts). A missing control, a channel and a missing target joint take different refusal paths. The temporal drive law belongs to Kinematics.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An invalid control must visit zero moments. A requested valid subtree reads its mass rows. A sliding axis returns mass without a rotational tensor. A rotating axis supplies the positive tensor case.
- Shape construction: The reader uses placed moments directly. It must not build collision solids, reassemble the model or derive mass from display meshes.
- Spatial queries: Subtree containment follows child links. No distance bound selects bodies. Include a remote descendant even if another link is closer to the joint.
- Coupling: For positive mass, combine first moments and project the tensor about the joint on its rotated axis. With zero total mass the joint origin is the center convention and both load scalars are zero.
- Numerical decisions: Compare an offset pair of bodies with independent parallel-axis arithmetic. Include two zero-mass rows, one translated body, a slider and ordered refusal findings. No spatial sign predicate decides the load.
- Approximation: There is no motion sample or fitted inertia law. Check numerical error for a light distant body and translated joint before the drive consumer uses the value.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L278) asserts the missing-drive case. Positive loads need the subtree and moment controls. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A prepared reader retains loads by target and reads each immutable link's moment rows on demand. Two controls on a shared target should aggregate once. [preparePartReader.test.ts](../../src/internal/part-model/preparePartReader.test.ts) describes subtree reads. Geometry lacks independent zero-load and changed-mass results on fresh readers.

- satisfied: false
