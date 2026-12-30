# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.draft

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionWriting.draft](../../src/services/AutoMovieKinematicsMotionWriting.ts) forwards a solved movement to [draftStagedMotion](../../src/internal/staged-motion/draftStagedMotion.ts). [writeCurves](../../src/internal/staged-motion/writeCurves.ts) assembles placements, relations, loose blocks and named instants. [writeEvents](../../src/internal/staged-motion/writeEvents.ts) supplies the event timeline. The draft attaches tie state and returns its findings without assigning world points or a digest. These decisions use the supplied schedule and data for any body.

[Draft parity](~AutoMovieKinematicsMotionWritingDraft.test) compares lifting, digging and cyclic hinge movements with final writing. Earlier package and local checks passed before cancellation and lead preparation changed. A supplied impact used to survive its statement's cut. Kinematics must compare both writers at equal-time entry and cancellation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [draftStagedMotion](../../src/internal/staged-motion/draftStagedMotion.ts) calls the curve and event writers once each. It performs zero structural checks, event frame placements, seam checks, group listings and hashes. [prepareRelations](../../src/internal/staged-motion/prepareRelations.ts) allocates a part list only for a surviving relation.
- Direct calculation: reviewed and applied. [bindLead](../../src/internal/staged-motion/bindLead.ts) resolves the original lead keys. [writeLead](../../src/internal/staged-motion/writeLead.ts) restricts the resulting cubics to their phases or writes the declared constant or leader transition.
- Solving: reviewed and inapplicable. The movement supplies poses and simulation samples. No target or physical response remains for the draft to solve.
- Decomposition: reviewed and applied. [InstantList](../../src/internal/staged-motion/InstantList.ts) retains declared clocks independently of action events. [beforeCut](../../src/internal/staged-motion/beforeCut.ts) rejects a child event at or after its cut. The statement address includes both path and pass.
- Bounds: reviewed and applied. [spanOf](../../src/internal/staged-motion/spanOf.ts) clips to the earliest cut, release or output end. A cut at entry cancels a relation even on a still staging. A still relation with no such cut remains visible. The end edge of a shortened relation closes the incoming interval.
- Simplification: reviewed and applied. A keyed lead spanning P live phases now binds once instead of P times. A cancelled relation binds zero times. [writeLead](../../src/internal/staged-motion/writeLead.ts) skips keys at or before the phase start by binary search, then copies only interior knots. For K keys over P nonoverlapping phases the searches cost O(P log(K + 1)) and at most K interior copies replace P full key scans. The first declared share is read for fallback only when binding fails. The impact address index is built only on the first admissible impact.
- Approximation: reviewed and inapplicable. The draft copies the original movement coefficients. A lead uses the original knot times and cubic restriction. No sampled fit or frame rounding changes an event.

The earlier [draft controls](~AutoMovieKinematicsMotionWritingDraft.test) checked an empty digest, omitted groups and playback parity. [Nested cancellation](staging-playing/playLegs.test) distinguishes a retained 0.75 s clock from a contact clipped at 0.5 s. Current results for these cases and the coincident impact path are unavailable.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The draft and final writer share [writeCurves](../../src/internal/staged-motion/writeCurves.ts), [prepareWriting](../../src/internal/staged-motion/prepareWriting.ts) and [writeEvents](../../src/internal/staged-motion/writeEvents.ts). Each write owns its relation numbering. A keyed lead with no reached key retains the first declared share and [writeRelations](../../src/internal/staged-motion/writeRelations.ts) reports the missing input once. Draft emission prepares no playback. A downstream reader prepares its own selection.

[Draft edit and restore](~AutoMovieKinematicsMotionWritingDraft.test) passed in the earlier selection. It cannot establish current per-phase counts or unchanged-group reuse. Kinematics must compare cancelled and restored events, ordered findings, both cut sides and the untouched prefix against fresh compilation. No independent review or current run has occurred.

- satisfied: false

# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionWriting.write](../../src/services/AutoMovieKinematicsMotionWriting.ts) delegates to [writeStagedMotion](../../src/internal/staged-motion/writeStagedMotion.ts). The writer assembles movement and events, checks structure, places relation edges and checks seams before listing groups and computing the digest. Structural failure preserves the available motion and events with findings and skips the unsafe reads. [Motion writing](~AutoMovieKinematicsMotionWriting.test) exercises a falling box, handover from a hook to a truck, repeating movements and a still pose. [Detached-link cases](~AutoMovieKinematicsMotionWriting.parted.test) exercise independent roots.

A cancelled impact could win the same-link tie before writing. [strikesOf](../../src/internal/strike-resolving/strikesOf.ts) now examines goal, touch and relation edge times before [strikesAt](../../src/internal/strike-resolving/strikesAt.ts) ranks them. [activeMeetings](../../src/internal/contact-resting/activeMeetings.ts) excludes cancelled laws. Physics still supplies each surviving material response. At the cut [meetsAtCut](../../src/internal/staged-motion/beforeCut.ts) keeps the incoming law only if it started earlier and no earlier cut ended it. A new relation or goal at the cut remains cancelled. The writer applies the same distinction to externally supplied impacts without requiring an unrelated impact to have a relation. An earlier package check passed 6,391 prior Kinematics cases. Kinematics needs fresh public results and review for the new selection.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [prepareRelations](../../src/internal/staged-motion/prepareRelations.ts) numbers surviving intervals before preparing leads. [writeStagedMotion](../../src/internal/staged-motion/writeStagedMotion.ts) asks for one frame per distinct edged relation. With no changing placement or detached link it builds zero shared seam readers. With either it builds one for the seam bodies and frame chains.
- Direct calculation: reviewed and applied. [writeLead](../../src/internal/staged-motion/writeLead.ts) expresses a leader transition as a cubic or difference of cubics. [placeEvents](../../src/internal/staged-motion/placeEvents.ts) reads entry on the right and release on the left. Surface normals follow the placed frame's Y axis.
- Solving: reviewed and inapplicable to writing. Impulses and body curves are inputs. [checkSeams](../../src/internal/staged-motion/checkSeams.ts) inspects the composed motion and reports jumps without changing the solved movement.
- Decomposition: reviewed and applied. [writeEvents](../../src/internal/staged-motion/writeEvents.ts) separates interval edges, single changes, instants and impacts. [orderEvents](../../src/internal/staged-motion/orderEvents.ts) sorts by second, path, pass and kind. A retained named clock need not produce an action event. [Act construction](../../../motions/src/internal/statement/act.ts) puts public cues outside the cuttable group. [Interrupted playback](../../../motions/src/internal/test/staging/playInterrupted.ts) requires one event for each such cue, with the original time. A nested cue inside a cancelled group retains its time in the instant table alone.
- Bounds: reviewed and applied. [spanOf](../../src/internal/staged-motion/spanOf.ts) limits relation lifetime to the output interval and earliest cut. [beforeCut](../../src/internal/staged-motion/beforeCut.ts) uses strict precedence without an epsilon. A cut at release suppresses a declared release strike while retaining the closing edge. An impulse needs a nonempty outgoing interval. Seam comparisons use the staging tolerances.
- Simplification: reviewed and applied. [bindLead](../../src/internal/staged-motion/bindLead.ts) constructs one bound per surviving keyed declaration across phases. [turnFrames](../../src/internal/staged-motion/turnFrames.ts) groups fixed frames by body and link and reuses the preceding second and side. Rejected impacts require zero statement-address indexing.
- Approximation: reviewed and inapplicable to cancellation. Output truncation in [endStagedMotion](../../src/internal/staged-motion/endStagedMotion.ts) preserves the motion up to the endpoint. The writer transfers original times and evaluates curves on the specified side without a fitted replacement.

In earlier local testing, [impact seam controls](staged-motion/checkSeams.test) passed the two-reads-per-body limit for 8 and 16 simultaneous impacts. [Impact path and pass](staged-motion/writeEvents.test), [ranking](../../src/internal/strike-resolving/strikesOf.test.ts), [phase shares](solve-order/relationShares.test) and [keyed lead writing](~AutoMovieKinematicsMotionWriting.test) still need current results, including a cancelled higher-ranked competitor, an incoming law at the cut, a law starting at the cut and a surviving simultaneous blow.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareWriting](../../src/internal/staged-motion/prepareWriting.ts) passes each phase's relation shares to both holder and lead assembly. [prepareRelations](../../src/internal/staged-motion/prepareRelations.ts) retains a bound or a missing-key result for the duration of the write. [writeRelations](../../src/internal/staged-motion/writeRelations.ts) emits the missing-key finding in the original declaration context. No cross-request cache participates.

[turnFrames](../../src/internal/staged-motion/turnFrames.ts) passes the seam playback to [followFrames](../../src/internal/staged-motion/followFrames.ts). Covered chains use that playback. Mass reads prepare weights separately to preserve their findings. [checkSeams](../../src/internal/staged-motion/checkSeams.ts) reads the same prepared placements through [readStagedMotion](../../src/internal/staged-motion/readStagedMotion.ts). Each cut selects its own section without a new solve.

[Curve deduplication and digest restoration](~AutoMovieKinematicsMotionWriting.test) passed in earlier package and local checks. These runs predate the common lead binding and impact filtering. Kinematics still needs shared preparation counts, zero solves from first read and a fresh comparison of original, shortened and restored group motion, relation indices, findings and digest. Consumer checks and independent review remain outstanding.

- satisfied: false
