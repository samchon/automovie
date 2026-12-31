# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.draft

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionWriting.draft](../../src/services/AutoMovieKinematicsMotionWriting.ts) forwards a solved movement to [draftStagedMotion](../../src/internal/staged-motion/draftStagedMotion.ts). [writeCurves](../../src/internal/staged-motion/writeCurves.ts) assembles placements, relations, loose blocks and named instants. [writeEvents](../../src/internal/staged-motion/writeEvents.ts) supplies the event timeline. The draft attaches tie state and returns its findings without assigning world points or a digest. These decisions use the supplied schedule and data for any body.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [draftStagedMotion](../../src/internal/staged-motion/draftStagedMotion.ts) calls the curve and event writers once each. It performs zero structural checks, event frame placements, seam checks, group listings and hashes. [prepareRelations](../../src/internal/staged-motion/prepareRelations.ts) allocates a part list only for a surviving relation.
- Direct calculation: reviewed and applied. [bindLead](../../src/internal/staged-motion/bindLead.ts) resolves the original lead keys. [writeLead](../../src/internal/staged-motion/writeLead.ts) restricts the resulting cubics to their phases or writes the declared constant or leader transition.
- Solving: reviewed and inapplicable. The movement supplies poses and simulation samples. No target or physical response remains for the draft to solve.
- Decomposition: reviewed and applied. [InstantList](../../src/internal/staged-motion/InstantList.ts) retains declared clocks independently of action events. [beforeCut](../../src/internal/staged-motion/beforeCut.ts) rejects a child event at or after its cut. The statement address includes both path and pass.
- Bounds: reviewed and applied. [spanOf](../../src/internal/staged-motion/spanOf.ts) clips to the earliest cut, release or output end. A cut at entry cancels a relation even on a still staging. A still relation with no such cut remains visible. The end edge of a shortened relation closes the incoming interval.
- Simplification: reviewed and applied. A keyed lead spanning P live phases binds once instead of P times. A cancelled relation binds zero times. [writeLead](../../src/internal/staged-motion/writeLead.ts) skips keys at or before the phase start by binary search, then copies only interior knots. For K keys over P nonoverlapping phases the searches cost O(P log(K + 1)) and at most K interior copies replace P full key scans. The first declared share is read for fallback only when binding fails. The impact address index is built only on the first admissible impact. [coverBody](../../src/internal/staged-motion/coverBody.ts) gets the phases of its own body from [holdBodies](../../src/internal/staged-motion/holdBodies.ts) and goes on in them from entry to entry, because the entries come by their begin. An entry reads the phases that it meets and at most one on each side, where it searched the phases of all bodies before.
- Approximation: reviewed and inapplicable. The draft copies the original movement coefficients. A lead uses the original knot times and cubic restriction. No sampled fit or frame rounding changes an event.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The draft and final writer share [writeCurves](../../src/internal/staged-motion/writeCurves.ts), [prepareWriting](../../src/internal/staged-motion/prepareWriting.ts) and [writeEvents](../../src/internal/staged-motion/writeEvents.ts). Each write owns its relation numbering. A keyed lead with no reached key retains the first declared share and [writeRelations](../../src/internal/staged-motion/writeRelations.ts) reports the missing input once. Draft emission prepares no playback. A downstream reader prepares its own selection.

- satisfied: true

# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionWriting.write](../../src/services/AutoMovieKinematicsMotionWriting.ts) delegates to [writeStagedMotion](../../src/internal/staged-motion/writeStagedMotion.ts). The writer assembles movement and events, checks structure, places relation edges and checks seams before listing groups and computing the digest. Structural failure preserves the available motion and events with findings and skips the unsafe reads.

A cancelled impact could once win the tie of two impacts on one link before writing. [strikesOf](../../src/internal/strike-resolving/strikesOf.ts) examines goal, touch and relation edge times before [strikesAt](../../src/internal/strike-resolving/strikesAt.ts) ranks them. [activeMeetings](../../src/internal/contact-resting/activeMeetings.ts) excludes cancelled laws. Physics supplies each surviving material response. At the cut [meetsAtCut](../../src/internal/staged-motion/meetsAtCut.ts) keeps the incoming law only if it started earlier and no earlier cut ended it. A new relation or goal at the cut remains cancelled. The writer applies the same distinction to externally supplied impacts without requiring an unrelated impact to have a relation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [prepareRelations](../../src/internal/staged-motion/prepareRelations.ts) numbers surviving intervals before preparing leads. [writeStagedMotion](../../src/internal/staged-motion/writeStagedMotion.ts) asks for one frame per distinct edged relation. With no changing placement or detached link it builds zero shared seam readers. With either it builds one for the seam bodies and frame chains.
- Direct calculation: reviewed and applied. [writeLead](../../src/internal/staged-motion/writeLead.ts) expresses a leader transition as a cubic or difference of cubics. [placeEvents](../../src/internal/staged-motion/placeEvents.ts) reads entry on the right and release on the left. Surface normals follow the placed frame's Y axis.
- Solving: reviewed and inapplicable to writing. Impulses and body curves are inputs. [checkSeams](../../src/internal/staged-motion/checkSeams.ts) inspects the composed motion and reports jumps without changing the solved movement.
- Decomposition: reviewed and applied. [writeEvents](../../src/internal/staged-motion/writeEvents.ts) separates interval edges, single changes, instants and impacts. [orderEvents](../../src/internal/staged-motion/orderEvents.ts) sorts by second, path, pass and kind. A retained named clock need not produce an action event. [Act construction](../../../motions/src/internal/statement/act.ts) puts public cues outside the cuttable group. A nested cue inside a cancelled group retains its time in the instant table alone.
- Bounds: reviewed and applied. [spanOf](../../src/internal/staged-motion/spanOf.ts) limits relation lifetime to the output interval and earliest cut. [beforeCut](../../src/internal/staged-motion/beforeCut.ts) uses strict precedence without an epsilon. A cut at release suppresses a declared release strike while retaining the closing edge. An impulse needs a nonempty outgoing interval. Seam comparisons use the staging tolerances.
- Simplification: reviewed and applied. [bindLead](../../src/internal/staged-motion/bindLead.ts) constructs one bound per surviving keyed declaration across phases. [turnFrames](../../src/internal/staged-motion/turnFrames.ts) groups fixed frames by body and link and reuses the preceding second and side. Rejected impacts require zero statement-address indexing. The holders of a body are read once in order of time, as the draft does it.
- Approximation: reviewed and inapplicable to cancellation. Output truncation in [endStagedMotion](../../src/internal/staged-motion/endStagedMotion.ts) preserves the motion up to the endpoint. The writer transfers original times and evaluates curves on the specified side without a fitted replacement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareWriting](../../src/internal/staged-motion/prepareWriting.ts) passes each phase's relation shares to both holder and lead assembly. [prepareRelations](../../src/internal/staged-motion/prepareRelations.ts) retains a bound or a missing-key result for the duration of the write. [writeRelations](../../src/internal/staged-motion/writeRelations.ts) emits the missing-key finding in the original declaration context. No cross-request cache participates.

[turnFrames](../../src/internal/staged-motion/turnFrames.ts) passes the seam playback to [followFrames](../../src/internal/staged-motion/followFrames.ts). Covered chains use that playback. Mass reads prepare weights separately to preserve their findings. [checkSeams](../../src/internal/staged-motion/checkSeams.ts) reads the same prepared placements through [readStagedMotion](../../src/internal/staged-motion/readStagedMotion.ts). Each cut selects its own section without a new solve.

- satisfied: true
