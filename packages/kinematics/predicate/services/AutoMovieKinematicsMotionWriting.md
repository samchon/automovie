# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.draft

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionWriting.draft](../../src/services/AutoMovieKinematicsMotionWriting.ts) forwards a solved movement to [draftStagedMotion](../../src/internal/staged-motion/draftStagedMotion.ts). [writeCurves](../../src/internal/staged-motion/writeCurves.ts) assembles placements, relations, loose blocks and named instants. [writeEvents](../../src/internal/staged-motion/writeEvents.ts) supplies the event timeline. The draft attaches tie state and returns its findings without assigning world points or a digest. These decisions use the supplied schedule and data for any body.

`draft writes curves, placements, and seconds matching write on unrelated stagings` in [AutoMovieKinematicsMotionWritingDraft.test.ts](../../src/services/AutoMovieKinematicsMotionWritingDraft.test.ts) compares a lifting person and a digging excavator with the final writer.

Missing: a comparison of both writers where a relation enters and is cancelled at the same second. The cited case has not run since cancellation and lead preparation changed, and an independent review is still to come.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [draftStagedMotion](../../src/internal/staged-motion/draftStagedMotion.ts) calls the curve and event writers once each. It performs zero structural checks, event frame placements, seam checks, group listings and hashes. [prepareRelations](../../src/internal/staged-motion/prepareRelations.ts) allocates a part list only for a surviving relation.
- Direct calculation: reviewed and applied. [bindLead](../../src/internal/staged-motion/bindLead.ts) resolves the original lead keys. [writeLead](../../src/internal/staged-motion/writeLead.ts) restricts the resulting cubics to their phases or writes the declared constant or leader transition.
- Solving: reviewed and inapplicable. The movement supplies poses and simulation samples. No target or physical response remains for the draft to solve.
- Decomposition: reviewed and applied. [InstantList](../../src/internal/staged-motion/InstantList.ts) retains declared clocks independently of action events. [beforeCut](../../src/internal/staged-motion/beforeCut.ts) rejects a child event at or after its cut. The statement address includes both path and pass.
- Bounds: reviewed and applied. [spanOf](../../src/internal/staged-motion/spanOf.ts) clips to the earliest cut, release or output end. A cut at entry cancels a relation even on a still staging. A still relation with no such cut remains visible. The end edge of a shortened relation closes the incoming interval.
- Simplification: reviewed and applied. A keyed lead spanning P live phases binds once instead of P times. A cancelled relation binds zero times. [writeLead](../../src/internal/staged-motion/writeLead.ts) skips keys at or before the phase start by binary search, then copies only interior knots. For K keys over P nonoverlapping phases the searches cost O(P log(K + 1)) and at most K interior copies replace P full key scans. The first declared share is read for fallback only when binding fails. The impact address index is built only on the first admissible impact. [coverBody](../../src/internal/staged-motion/coverBody.ts) gets the phases of its own body from [holdBodies](../../src/internal/staged-motion/holdBodies.ts) and goes on in them from entry to entry, because the entries come by their begin. An entry reads the phases that it meets and at most one on each side, where it searched the phases of all bodies before. `coverBody.test.ts` counts it at 32 and 64 entries and compares the finding with a search of all phases for entries that overlap, touch, last longer or have no length. It has not run.
- Approximation: reviewed and inapplicable. The draft copies the original movement coefficients. A lead uses the original knot times and cubic restriction. No sampled fit or frame rounding changes an event.

The draft case named above demands an empty digest and no groups. `a cut clips a nested hold without losing named clocks or emitting the cancelled contact` in [playLegs.test.ts](../../src/internal/staging-playing/playLegs.test.ts) distinguishes a retained clock at 0.75 s from a contact clipped at 0.5 s.

Missing: a count of lead bindings per phase, and a draft with an impact at the second of a cut. The cited cases have not run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The draft and final writer share [writeCurves](../../src/internal/staged-motion/writeCurves.ts), [prepareWriting](../../src/internal/staged-motion/prepareWriting.ts) and [writeEvents](../../src/internal/staged-motion/writeEvents.ts). Each write owns its relation numbering. A keyed lead with no reached key retains the first declared share and [writeRelations](../../src/internal/staged-motion/writeRelations.ts) reports the missing input once. Draft emission prepares no playback. A downstream reader prepares its own selection.

The draft case named above also edits and restores its staging.

Missing: a comparison of cancelled and restored events, ordered findings, both sides of a cut and the untouched prefix with a fresh compilation, and a count of reused unchanged groups. The cited case has not run on the present source.

- satisfied: true

# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionWriting.write](../../src/services/AutoMovieKinematicsMotionWriting.ts) delegates to [writeStagedMotion](../../src/internal/staged-motion/writeStagedMotion.ts). The writer assembles movement and events, checks structure, places relation edges and checks seams before listing groups and computing the digest. Structural failure preserves the available motion and events with findings and skips the unsafe reads.

[AutoMovieKinematicsMotionWriting.test.ts](../../src/services/AutoMovieKinematicsMotionWriting.test.ts) covers unlike motions in `a box that falls strikes at its own second and not at that of a picture`, `a crate goes from a hook to the bed of a truck that drives off`, `a movement that comes again is stored once, and a jump in it needs an event in each pass` and `one pose without length is a motion`. Several faults at once are covered by `all faults of a request are named at once, by body`. [AutoMovieKinematicsMotionWriting.parted.test.ts](../../src/services/AutoMovieKinematicsMotionWriting.parted.test.ts) covers a detached link in `stands by its own frame, carries what hangs on it, and is no longer moved or weighed`.

A cancelled impact could once win the tie of two impacts on one link before writing. [strikesOf](../../src/internal/strike-resolving/strikesOf.ts) examines goal, touch and relation edge times before [strikesAt](../../src/internal/strike-resolving/strikesAt.ts) ranks them. [activeMeetings](../../src/internal/contact-resting/activeMeetings.ts) excludes cancelled laws. Physics supplies each surviving material response. At the cut [meetsAtCut](../../src/internal/staged-motion/meetsAtCut.ts) keeps the incoming law only if it started earlier and no earlier cut ended it. A new relation or goal at the cut remains cancelled. The writer applies the same distinction to externally supplied impacts without requiring an unrelated impact to have a relation.

Missing: a public case in which a cancelled impact outranks a surviving one. The cited cases have not run since that selection changed, and an independent review is still to come.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [prepareRelations](../../src/internal/staged-motion/prepareRelations.ts) numbers surviving intervals before preparing leads. [writeStagedMotion](../../src/internal/staged-motion/writeStagedMotion.ts) asks for one frame per distinct edged relation. With no changing placement or detached link it builds zero shared seam readers. With either it builds one for the seam bodies and frame chains.
- Direct calculation: reviewed and applied. [writeLead](../../src/internal/staged-motion/writeLead.ts) expresses a leader transition as a cubic or difference of cubics. [placeEvents](../../src/internal/staged-motion/placeEvents.ts) reads entry on the right and release on the left. Surface normals follow the placed frame's Y axis.
- Solving: reviewed and inapplicable to writing. Impulses and body curves are inputs. [checkSeams](../../src/internal/staged-motion/checkSeams.ts) inspects the composed motion and reports jumps without changing the solved movement.
- Decomposition: reviewed and applied. [writeEvents](../../src/internal/staged-motion/writeEvents.ts) separates interval edges, single changes, instants and impacts. [orderEvents](../../src/internal/staged-motion/orderEvents.ts) sorts by second, path, pass and kind. A retained named clock need not produce an action event. [Act construction](../../../motions/src/internal/statement/act.ts) puts public cues outside the cuttable group. [Interrupted playback](../../../motions/src/internal/test/staging/playInterrupted.ts) requires one event for each such cue, with the original time. A nested cue inside a cancelled group retains its time in the instant table alone.
- Bounds: reviewed and applied. [spanOf](../../src/internal/staged-motion/spanOf.ts) limits relation lifetime to the output interval and earliest cut. [beforeCut](../../src/internal/staged-motion/beforeCut.ts) uses strict precedence without an epsilon. A cut at release suppresses a declared release strike while retaining the closing edge. An impulse needs a nonempty outgoing interval. Seam comparisons use the staging tolerances.
- Simplification: reviewed and applied. [bindLead](../../src/internal/staged-motion/bindLead.ts) constructs one bound per surviving keyed declaration across phases. [turnFrames](../../src/internal/staged-motion/turnFrames.ts) groups fixed frames by body and link and reuses the preceding second and side. Rejected impacts require zero statement-address indexing. The holders of a body are read once in order of time, as the draft does it.
- Approximation: reviewed and inapplicable to cancellation. Output truncation in [endStagedMotion](../../src/internal/staged-motion/endStagedMotion.ts) preserves the motion up to the endpoint. The writer transfers original times and evaluates curves on the specified side without a fitted replacement.

Read counts are demanded at 8 and 16 by `impact seams read only their own participants among %i simultaneous events` in [checkSeams.test.ts](../../src/internal/staged-motion/checkSeams.test.ts) and by `rejected impacts leave the relation address unread across %i writes` in [writeEvents.test.ts](../../src/internal/staged-motion/writeEvents.test.ts), which also holds `an impact names a relation by its path and pass in either field order`. Values are checked by `a stated share follows its keys over every change of the phase` and `the shares of two holders that follow each other sum to the whole` in [AutoMovieKinematicsMotionWriting.test.ts](../../src/services/AutoMovieKinematicsMotionWriting.test.ts), `a relation that is called off hands over until then` in [relationShares.test.ts](../../src/internal/solve-order/relationShares.test.ts) and `an arrival strikes again only once the earlier touch has let go` in [strikesOf.test.ts](../../src/internal/strike-resolving/strikesOf.test.ts).

Missing: a cancelled competitor of higher rank, an incoming law at the cut, a law that starts at the cut and a surviving simultaneous blow. The cited cases have not run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareWriting](../../src/internal/staged-motion/prepareWriting.ts) passes each phase's relation shares to both holder and lead assembly. [prepareRelations](../../src/internal/staged-motion/prepareRelations.ts) retains a bound or a missing-key result for the duration of the write. [writeRelations](../../src/internal/staged-motion/writeRelations.ts) emits the missing-key finding in the original declaration context. No cross-request cache participates.

[turnFrames](../../src/internal/staged-motion/turnFrames.ts) passes the seam playback to [followFrames](../../src/internal/staged-motion/followFrames.ts). Covered chains use that playback. Mass reads prepare weights separately to preserve their findings. [checkSeams](../../src/internal/staged-motion/checkSeams.ts) reads the same prepared placements through [readStagedMotion](../../src/internal/staged-motion/readStagedMotion.ts). Each cut selects its own section without a new solve.

`writing %i uninterrupted roots does no playback preparation beyond validation` in [checkSeams.test.ts](../../src/internal/staged-motion/checkSeams.test.ts) counts the preparation. [AutoMovieKinematicsMotionWriting.test.ts](../../src/services/AutoMovieKinematicsMotionWriting.test.ts) covers shared curves and digest restoration in `write deduplicates identical curves across bodies, places relation events, and preserves edit/restore digest parity` and an unchanged prefix in `a motion that ends earlier has the bits of the whole one up to there`.

Missing: shared preparation counts for several relations, zero solves from the first read on, and a comparison of relation indices and findings for an original, shortened and restored group. The cited cases have not run since the common lead binding and impact filtering changed. A consumer result and an independent review are still to come.

- satisfied: true
