# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[judgeAnswer](../../src/internal/staging-playing/judgeAnswer.ts) is the one rule that turns an answer of a report into a state of an audit. A wish gives `null`, whether the whole statement or one answer is a wish. It reads no motion, action, body or rig. The [Compiler audit](../../../compiler/src/internal/audit/auditStagings.ts) calls it for the answers of each staging and [tellMissed](../../src/internal/staging-playing/tellMissed.ts) applies the same rule to a report.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A wish returns before the outcome is read.
- Direct calculation: reviewed and applied. One `switch` over the type of the outcome.
- Solving: reviewed and not applicable. Nothing is unknown.
- Decomposition: reviewed and applied. The report and the audit share the rule.
- Bounds: reviewed and not applicable. The outcomes are a closed list.
- Simplification: reviewed and applied. Nothing is allocated.
- Approximation: reviewed and not applicable. The answer is discrete.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps nothing and prepares nothing. It is a constant number of comparisons for each answer, so a kept result would cost as much as the rule. Playback does not call it.

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.play

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts) resolves the demand, opens the declaration and adopts a continuation. [playStagingMotion](../../src/internal/staging-playing/playStagingMotion.ts) hands the reading, the demand and the earlier legs to the player of the legs. The injected inspector gets the finished motion, a usable prefix or the standing motion. A failure keeps the findings of the declaration, of the movement and of the inspector. A declaration that cannot be read leaves no movement. The report is made apart from it. The [Compiler](../../../compiler/src/internal/staging-compilation/registerStaging.ts) calls it for each staging.

No branch names a motion, a body or a rig. The clock, the written curves and the physical response answer different questions. A declared curve supplies values once its times are known. A free moment, an unknown contact time or an unmet target can still need a solution. Physics owns forces, collisions and dynamics. A recorded result or a re-used step alone cannot establish that a solve was necessary.

What a requested body can meet belongs to the demand. [playLeg](../../src/internal/staging-playing/playLeg.ts) asks [selfMoving](../../src/internal/staging-playing/selfMoving.ts) after the clock which bodies fall whole or swing behind a released joint, and traces the outputs again with their possible meetings. With clearance every reached group of solids participates. Without clearance a reached group needs collision partners only if some member can move by its own mechanics. [solidLifetimes](../../src/internal/movement-plan/solidLifetimes.ts) keeps overlapping lives and shared cuts together. An unresolved lifetime or a potentially changing group keeps the broad trace. A body that a solve brings to a loose thing outside of its laid way is found by [findReached](../../src/internal/leg-solving/findReached.ts) behind the last step, and the leg is played again with it in the run.

The [Compiler staging reader](../../../compiler/src/internal/staging-compilation/registerStaging.ts) identifies starts inferred from placements. The opening and every later decision pass those ids to [readStaging](../../src/internal/staging-reading/readStaging.ts). The opening had been handed the reading without them, so an inherited body with an inferred start began at its placement and only a later decision read it otherwise. Both now use one bound reading in `compileStagingMotion`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [resolveDemand](../../src/internal/staging-playing/resolveDemand.ts) selects the inputs before the opening. Inline rigs and a stated clearance skip the look for drawn bodies. [unreadWays](../../src/internal/staging-playing/unreadWays.ts) leaves out paths that no output reads, and gives one back when a wider demand reads it.
- Direct calculation: reviewed and applied to explicit values. [coordinateTracks](../../src/internal/staging-reading/coordinateTracks.ts) calls [expandOscillation](../../src/internal/staging-reading/expandOscillation.ts) for a declared oscillation. A period P and cycle count n give 2n + 1 extrema at the initial offset plus i times P/2. Each excursion multiplies the preceding one by the negative square root of retention. Settling replaces the final excursion with zero. Every extremum has zero rate. Invalid or indistinguishable times leave the initial declaration without repetition and produce findings. No physical response is needed to determine these values.

For a single keys statement on one body with a fixed root and at least one unknown coordinate, [settleJoint](../../src/internal/pose-solve/settleJoint.ts) can assign the requested coordinates directly for keyed, eased or even pace. Every unknown coordinate must have one finite target with equal lower and upper bounds and a positive cost. The branch excludes `by`, `swing`, ties, rig relations and starting rates or velocity. The target must be strictly inside each coordinate's available range evaluated at the target pose. The direct answer records zero solver rounds, zero residual and no active limits. This rule concerns a single pose. It does not determine when contacts happen, certify a whole interval or remove another statement's constraints.

The eased keys can use the direct rule only when all its preconditions hold. [keepDemandedBase](../../src/internal/staging-playing/keepDemandedBase.ts) can reuse an earlier motion for selected independent bases and paths after comparing their schedule, rigs, demand and observed inputs.

[piecesFromStart](../../src/internal/frame-moving/piecesFromStart.ts) groups the movement for multiple starts. [impactsAt](../../src/internal/strike-resolving/impactsAt.ts) shares one sided lookup for the incoming poses and any bodies starting at the hit. [prepareIncoming](../../src/internal/strike-resolving/prepareIncoming.ts) keeps the incoming flight separate from the earlier approach and indexes each only on demand. [applyJointImpacts](../../src/internal/strike-resolving/applyJointImpacts.ts) uses a direct search for a single changed body.

[turnStrikes](../../src/internal/strike-resolving/turnStrikes.ts) shares the lookup among strike directions. [struckTurnings](../../src/internal/strike-resolving/struckTurnings.ts) uses the original index only for impacts that still read those pieces. [wantedFrames](../../src/internal/frame-adding/wantedFrames.ts) supplies the frame reader prepared beside the bounds. The original movement has a separate lazy lookup when a parting changed the list used for bounds. A settled landing can supply position bounds even when the heading is undetermined.

[playMoment](../../src/internal/staged-motion/playMoment.ts) reads the compiled curves at the requested second and side. [prepareStagedMotion](../../src/internal/staged-motion/prepareStagedMotion.ts) and [activeCurves](../../src/internal/staged-motion/activeCurves.ts) prepare held ends for the selected curves. A repeated player restores the slots it changed before another reading. A single reading needs no restoration. These operations do not decide contacts or infer missing trajectories.

- Solving: reviewed for the physical inputs. [simulatedFrom](../../src/internal/loose-running/simulatedFrom.ts) selects when a loose part requested by a statement starts to need its own motion. Before that time it follows its carrier. [groupLoose](../../src/internal/loose-running/groupLoose.ts) groups fitted sheets with the carrier while the support applies. [fittedSupports](../../src/internal/loose-running/fittedSupports.ts) reads the declared dressing and carrier pose on the requested side. It averages sewn vertices and transforms the fit with the moving root. [simulateLoose](../../src/internal/loose-running/simulateLoose.ts) supplies Physics with the original support interval on continuation. The response after release can be unknown even with a fully specified carrier curve.

- Decomposition: reviewed and applied. Each step holds the bodies that depend on each other. [sameBodies](../../src/internal/staging-playing/sameBodies.ts) joins moving bodies that a statement of either edition names together, and passes on what a carrier changes. A common fixed frame joins nothing.
- Reuse: a sticking impact that a loose run finds on its way ends the leg there. [findTouches](../../src/internal/contact-resting/findTouches.ts) reads it from the written run, [playLeg](../../src/internal/staging-playing/playLeg.ts) ends at its second without another play of the whole leg, and [changedBodies](../../src/internal/staging-playing/changedBodies.ts) lets the next leg begin anew only for the bodies that the new hold changes or that read them. A body beside it keeps its curves. A touch at a goal, at the begin of a leg or at a place that was known plays the leg again. Within a body that begins anew, [resumeStated](../../src/internal/leg-solving/resumeStated.ts) goes on coordinate by coordinate: a coordinate whose statement runs on keeps its time, and one that is called off brakes from its own value and rate.
- Bounds: reviewed and applied. [preparePlannedHorizon](../../src/internal/staging-playing/preparePlannedHorizon.ts) ends a leg at a known decision. The touch rounds have a limit from the number of bodies. A round behind `findReached` only adds bodies to a run, so there are no more of them than bodies. An unsettled meeting is told with its interval and its remainder. [nextDecision](../../src/internal/staging-playing/nextDecision.ts) charges one operation per search. [decideAt](../../src/internal/staging-playing/decideAt.ts) charges one per choice reached. With no seed it stops on the first met or undecided group. A seed needs all group outcomes. Events on their own charge no choice.
- Simplification: reviewed and applied. Rig references use identity and scope to avoid repeating a drawn-body lookup.
- Approximation: reviewed and applied. [fitCurve](../../src/internal/curve-writing/fitCurve.ts) writes the frames that the play reads as curves. It accepts a piece where the fourth rate of the movement bounds its error at every second, for the values and, where they are compared, for the speeds. The choice of what is reused approximates nothing. It compares seconds, values and sides of a cut exactly. A position can also pass by the largest endpoint error on each gap plus the sum of the acceleration bounds times the squared gap divided by eight. If only first rates are available, travel to the nearer sample is at most half the gap times the sum of the movement and fitted speeds. For velocity the error grows from the nearer reading by at most the sum of the acceleration bounds times half the gap. Their sum also bounds acceleration error directly. For an interval of length h and combined jerk J, the velocity error stays within J h² / 8 of its chord. Integrating the bound from the nearer endpoint covers position. Acceleration error departs from its mean by at most J h / 2, with the mean bounded by the sum of endpoint velocity errors divided by h. Rotation checks still apply where requested. [A projection](../../src/internal/least-work/boundProjected.ts) can have a proved landing point even when its heading vanishes. A branch change can leave a fit without a bound. The fallback to the original law then applies.

A demand of one point reads the original laws at that second while the motion is prepared. [playStagingMotion](../../src/internal/staging-playing/playStagingMotion.ts) puts the second into the passes, and [requestedInstants](../../src/internal/leg-solving/requestedInstants.ts) makes it a knot of the fits behind the output. Each fitter reads its law at a knot on both sides, so the curve has the value and the rate of the law there, whatever its error between two readings may be.

| Fit | Where the second enters |
| --- | --- |
| Bases, with their paces, moving frames, rings and followers | [layStated](../../src/internal/root-carrying/layStated.ts) and [layKeys](../../src/internal/joint-keeping/layKeys.ts), through `instants` of [BaseLaying](../../src/services/AutoMovieKinematicsBaseLaying.ts) |
| Coordinates that follow others, and swings at a border | [keepLed](../../src/internal/joint-keeping/keepLed.ts), [keepSwings](../../src/internal/joint-keeping/keepSwings.ts) and [resumeStated](../../src/internal/leg-solving/resumeStated.ts) |
| Roots in the axes of a bearer, held roots and roots under a mass | [fitRoot](../../src/internal/root-carrying/fitRoot.ts), [carryRoots](../../src/internal/root-carrying/carryRoots.ts) and [rootUnderMass](../../src/internal/root-carrying/rootUnderMass.ts) |
| Frames that others read | [trackFrame](../../src/internal/frame-moving/trackFrame.ts), [trackFrames](../../src/internal/frame-moving/trackFrames.ts) and [trackLoose](../../src/internal/loose-running/trackLoose.ts) |
| Ways and edges | [followWays](../../src/internal/way-playing/followWays.ts), [wayBelowBases](../../src/internal/way-playing/wayBelowBases.ts) and [trackEdge](../../src/internal/way-playing/trackEdge.ts) |
| Frames that additions move, and measures that they follow | [wantedFrames](../../src/internal/frame-adding/wantedFrames.ts), [raiseFrames](../../src/internal/frame-adding/raiseFrames.ts) and [followMeasures](../../src/internal/frame-adding/followMeasures.ts) |

A raised pose is solved there where it misses a tenth of the tolerance, unless a solved second lies nearer than the time tolerance. Three kinds of curves take no such knot. Keyed, eased and other cubic paces are the law itself. A path of a mass is a chosen input, from which `rootUnderMass` derives the root. The rounded corner of a table and the written rolling part keep the bound of their own writer, and [writeRolled](../../src/internal/surface-rolling/writeRolled.ts) keeps the dense curve where its comparison fails.

For an interval no finite list of seconds suffices. The fits then refine on the original law down to their limits, and what stays open is told as an `undecided` warning by [fitMotion](../../src/internal/curve-writing/fitMotion.ts), [openFit](../../src/internal/least-work/openFit.ts), the raise and the trace. The writer tells an orientation without a proved direction in the same way, and [tellUnprovedContacts](../../src/internal/leg-solving/tellUnprovedContacts.ts) a contact that no bound covers between its readings. The motion stays usable, and no curve over that time is claimed to be within the tolerance. A caller that needs the law at one second in it asks for that point. The knot there is accurate at its second and bounds nothing beside it.

[fitCurve](../../src/internal/curve-writing/fitCurve.ts) computes each quarter as the midpoint of the corresponding child interval. The branch boundaries of changing projection faces, degenerate headings and other discontinuous derived frames are not known in advance, so an unannounced change can lie between the readings of an open interval. [fitMotion](../../src/internal/curve-writing/fitMotion.ts) asks the source about each half of a span that has no whole-span rate. If either returns rates, an infinite parent bound requests subdivision. The children reuse exactly those answers in the same component fit. No derivative is extended through the switch. The time resolution and the existing proof budget limit recovery. When both halves lack rates, the original frame supplies the observations and the comparison stays open.

[followMeasures](../../src/internal/frame-adding/followMeasures.ts) writes the carried roots once and passes the requested factor tolerance to [traceMotion](../../src/internal/motion-measuring/traceMotion.ts). A travel trace can use the integral bound in [traceTravel](../../src/internal/motion-measuring/traceTravel.ts). Removing a lead while keeping the same curve formerly reused the old travel. [layAdded](../../src/internal/frame-adding/layAdded.ts) now compares the ordered leads of measured bodies, including the reference frame and both endpoints. An equal lead may reuse the layer. Release, edit and undo must agree with a fresh layer.

The fixed declaration masked a written reversal. [standingFrame](../../src/internal/least-work/standingFrame.ts) now distinguishes a declared start from a written root in [boundFrames](../../src/internal/frame-moving/boundFrames.ts) and [boundFrame](../../src/internal/least-work/boundFrame.ts). The direct reading and the bound use the written placement. [trackFrame](../../src/internal/frame-moving/trackFrame.ts) and [trackFrames](../../src/internal/frame-moving/trackFrames.ts) share the prepared piece index with their sided pose reads. An ordered body uses a binary search, and an unordered one preserves the original first covering piece and border rule. Independently of the number of samples, the bound collects the requested links and their common ancestors once per body.

[prepareStagedMotion](../../src/internal/staged-motion/prepareStagedMotion.ts) and [activeCurves](../../src/internal/staged-motion/activeCurves.ts) order final values by cut for repeated seeks. [playMoment](../../src/internal/staged-motion/playMoment.ts) skips the list before its first cut, applies only the reached prefix and restores only those slots using their prepared widths. A single exposure retains its evaluated slots.

When a requested bound is unavailable, the fitter checks the cubic of the observed errors and their rates and probes away from the quarters if they pass. The two frame components share their reads and emit one finding. A fresh excursion can still lie between all those readings, so agreement there certifies nothing.

When [playLeg](../../src/internal/staging-playing/playLeg.ts) keeps the contacts of a retimed play, it reuses that clock. A dropped or shortened contact or a new meeting that needs another solution spends a renewal and an attempt. Restoring omitted ways disables that shortcut on reentry. Restoring ways and [standing after a failed play](../../src/internal/staging-playing/compileStagingMotion.ts) each spend one fallback and one attempt before dispatch. Retaining a valid prefix starts no standing solve. A fixed end avoids that restart.

The [least-work curve comparison](../../src/internal/least-work/fitCurve.ts) checks the measured midpoint miss before applying the proof limits of four halvings and sixteen unmet comparisons. A miss beyond the allowance still requests normal subdivision. Exhaustion while seeking a proof returns an open result and reports the interval through `proof.open`. These limits concern proof work alone. They do not cap the total number of subdivisions for measured misses or certify an open interval.

The following producers can supply bounds on smooth spans within their domains. A cut changes the interval of comparison. An unknown rate leaves the corresponding comparison open.

| Frame | Bound |
| --- | --- |
| A frame of an unplayed movement, and a way in a frame that moves | [boundMotion](../../src/internal/frame-moving/boundMotion.ts), through the rates of links, tracks, masses, aims, means and projections |
| The links and roots that influences, loose parts and stated frames read | [boundFrames](../../src/internal/frame-moving/boundFrames.ts), with one pass over the links of a body for all of its frames, also in the axes of another link |
| A frame that additions move | [boundShift](../../src/internal/frame-adding/boundShift.ts) over the frame, the shifts and their axes |
| A frame on a cord, and the place of one on a sheet or a volume | [boundLoose](../../src/internal/loose-running/boundLoose.ts) over the stored cubics and the links that carry them |
| A root in the axes of its bearer | [fitRoot](../../src/internal/root-carrying/fitRoot.ts) and [carryRoots](../../src/internal/root-carrying/carryRoots.ts), through `seenRates` of the bearer and of the frame in which the root is stated |
| A root under a common mass | [rootUnderMass](../../src/internal/root-carrying/rootUnderMass.ts), from the turn, the arm to the mass and the seams, with the change of the rate where a contact asks for it |
| An edge between two frames | [trackEdge](../../src/internal/way-playing/trackEdge.ts), as an axis that is aimed from one end to the other |
| The poses of a raised frame and the links that are held beside it | [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts), from the rates of the links and those of what the additions ask, in [boundMoved](../../src/internal/frame-adding/boundMoved.ts) |
| A distance, an angle or a place between two frames that an addition follows | [boundTrack](../../src/internal/motion-measuring/boundTrack.ts), from the rates of both frames |

[trackFrame](../../src/internal/frame-moving/trackFrame.ts) and [trackFrames](../../src/internal/frame-moving/trackFrames.ts) pass a prepared movement lookup to [frameMotion](../../src/internal/frame-moving/frameMotion.ts). [readPose](../../src/internal/frame-moving/readPose.ts) selects a piece by body, second and side. The links of several requested frames can share an ancestor. Their separate placements after detachment still matter. [standingFrame](../../src/internal/least-work/standingFrame.ts) must respect an explicit root placement even for a body declared fixed.

When a projection changes face, a direction loses its heading, a sheet or volume changes orientation or a site slides along a cord, the source may supply no continuous bound. [fitMotion](../../src/internal/curve-writing/fitMotion.ts) compares the available readings and reports the interval as an `undecided` warning. The number of readings depends on the available rates and refinement.

A raised frame tells it once for each part of an addition, where a frame above has no bound or four halvings do not suffice. A followed measure tells it once for each trace. First rates of distances and angles can use the next derivative bounds, and path speed can use relative acceleration. Numerically differentiated second rates, components of a rotation vector, points on cords, slips, accumulated travel, forces and independently turning non-spherical solids can still lack a bound. Translation and the travel of sphere centres admit a speed bound even when the nearest pair changes. The distance between independently turning non-spherical solids can rise and fall between two compared places. An off-grid reading of the original law can expose the miss and trigger refitting. No finite set of readings proves an arbitrary gap, so each of these cases keeps its warning and no curve over it is claimed to be within the tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[trackLoose](../../src/internal/staged-motion/trackLoose.ts) assigns the grip in first-read order, then batches ordinary sites of each body and part and restores their original track positions. [followGrip](../../src/internal/staged-motion/followGrip.ts) keeps the block list for that grip and prepares both weights of a visited segment together. Missing endpoints and different neighbourhoods still prevent interpolation.

[markUnread](../../src/internal/staging-playing/markUnread.ts), [orderFinished](../../src/internal/staging-playing/orderFinished.ts), [openedOf](../../src/internal/staging-playing/openedOf.ts), [tellMissed](../../src/internal/staging-playing/tellMissed.ts) and [passTies](../../src/internal/staging-playing/passTies.ts) build their working indexes within each call. Reusing a decision within a leg still requires comparing its inputs.

[playLegs](../../src/internal/staging-playing/playLegs.ts) keeps the last decision and ordered findings within the leg, which fixes declarations, ties and plan. It checks the horizon, completed work, ordered runs, pieces and finish times. Supplied finish times are copied so an in-place edit invalidates the decision. [sameDraftClock](../../src/internal/staging-playing/sameDraftClock.ts) compares rebuilt schedule, tracks, steps, requests and touches by ordered contents for decisions. Other members, including services, retain identity checks. The draft writer keeps its identity checks throughout. A coefficient edit, a change in the sign of zero and a new service object each cost one search. Undo restores the answer with one search. A schedule-only miss requires contiguous nearest windows covering the full interval and the same clock and endpoints. Neither a measured miss nor an undecided window supplies this shortcut.

Within a request, [bindWeights](../../src/internal/leg-solving/bindWeights.ts) weighs each rig once for all legs and questions. [playLegs](../../src/internal/staging-playing/playLegs.ts) owns one list of [kept flights](../../src/internal/flight-timing/IKeptFlights.ts) for the whole compile and hands it to every play of every leg. So all rounds and legs share it, and so does a leg that is played again behind a pushed body, other ties or a refused edition. Such a play also starts from the looks, solves and clearances of the one before, except where the ties of a rig changed.

[timeFlights](../../src/internal/flight-timing/timeFlights.ts) and [departureOf](../../src/internal/flight-timing/departureOf.ts) write everything that a flight depends on with [inputOfFlight](../../src/internal/flight-timing/inputOfFlight.ts) before its influences are prepared: the id of the body, its begin, wishes, seconds, gravity, tolerance and written influences. Bodies and statements are named there by their place among those of the flight, because Physics only tells them apart by their numbers. [findKept](../../src/internal/flight-timing/findKept.ts) compares these values exactly. A changed force, mass, begin or goal misses the kept flight. A flight in which Physics told a finding is taken over only under equal staging numbers too, because its words can name them.

[tellKept](../../src/internal/flight-timing/tellKept.ts) tells the findings of a new and of a kept flight by the same way and in the same order: those of the preparation, those of the inertia, those of the flight. A doubt about a frame is kept with its statement and without a place. [readLaws](../../src/internal/outside-influence/readLaws.ts) hands it over so, and it gets its place in the declaration as that is now. A flight under weight alone leaves through the record of the Compiler.

Between the legs of one play, [changedBodies](../../src/internal/staging-playing/changedBodies.ts) reopens the bodies that a decision concerns. A phase cut that the decision moves behind its second reopens each moving body whose life meets it. A cut at the second itself is the seam of the legs and reopens nobody. What lies behind it stays within one phase, which is only shorter than before, so a curve kept to the limits of the longer phase also keeps to those of the shorter one.

Between editions, [compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts) lends an earlier one only for the same continuation, demand and supports. [playLegs](../../src/internal/staging-playing/playLegs.ts) matches the depth and the second of a leg and refuses changed ties. [sameBodies](../../src/internal/staging-playing/sameBodies.ts) reopens a body whose times, rig or cuts changed inside or at an end of its life. [openEdition](../../src/internal/staging-playing/openEdition.ts) keeps the others. A leg that is played again gets the looks, solves and clearances of the earlier one. Each is taken only where its inputs are equal.

The flights go on beside the legs, in one list for the whole play. A flight is found in whatever leg it lies, so a decision that is added or removed before it does not fly it again. Neither does a leg that is not handed on, because a rig in it has ties or a finding in it names no body. Their comparison names no number of the staging, so nothing is renumbered.

An edition that fails keeps what the next one can use. Where nothing was played, `compileStagingMotion` hands on the legs and flights that it was lent itself. Where it failed behind an accepted leg, its own legs go on, and those of the earlier edition follow behind them. A body that both have not moved alike up to there is open in these, so the next edition moves it anew. Beside its own flights it hands on those of the last whole edition, which [openFlights](../../src/internal/flight-timing/openFlights.ts) lends to the next one. That is one list however many editions fail in a row, and a whole edition drops it. A declaration that cannot be read leaves no answer in which anything could go on. The Compiler then lends that empty answer, and all is played again.

Nobody asks for the flights of a body that goes on as the earlier edition has moved it. `playLegs` notes from which second to which one each body does so: from the leg that takes its movement over up to the leg that plays it anew. At the end [closeFlights](../../src/internal/flight-timing/closeFlights.ts) keeps the earlier flights of a body that begin in such an interval. An edit elsewhere followed by one of the flying body therefore still finds them. A whole edition drops the other flights of the earlier one, so no chain of editions is kept, and nothing is kept outside of the session.

An unchanged root curve alone cannot justify reusing a followed measurement. [layAdded](../../src/internal/frame-adding/layAdded.ts) also compares the ordered leads of measured bodies, including the frame and both ends of each interval. Overlapping leads can change which axes apply. The comparison assumes immutable inputs. It does not prove that the earlier factor was continuously accurate.

A rebuilt layer reads again only what depends on the edit. [followMeasures](../../src/internal/frame-adding/followMeasures.ts) keeps the earlier curve of a measure where [findFollowed](../../src/internal/frame-adding/findFollowed.ts) names no body whose joints, root or leads have changed and the addition may be as wrong as before. [addLaws](../../src/internal/motion-addition/addLaws.ts) then keeps each law and sum that was written from the same curves. An addition that follows an edited row is measured and written anew, and an independent one is not.

[prepareMotionReader](../../src/internal/staged-motion/prepareMotionReader.ts) prepares the selected bodies of the written motion. Its reads use the compiled coefficients and forward placement. They do not revisit the earlier decision search, pose solve or flight. This is separate from preparing a new motion after an edit.

After reordering bodies the reader compares references by the resolved body id in each edition.

The second of a point demand belongs to the demand, so an edition for another second is not lent. [layAdded](../../src/internal/frame-adding/layAdded.ts) compares it too, and it is part of the recorded input of the bases.

The prior edition comparison also includes `placementStarts`. Replacing an inferred start by an equal explicit one can change inheritance without changing the frame. An edition with other ids is therefore not lent.

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[reportPlayed](../../src/internal/staging-playing/reportPlayed.ts) makes the report and its findings from a finished play. It hands the ways of [StepPlaying](../../src/services/AutoMovieKinematicsStepPlaying.ts), the motion and what the play has measured to `reportStaging`, turns missed answers into findings with [tellMissed](../../src/internal/staging-playing/tellMissed.ts) and leads each finding to its declaration. A standing motion has a report of its own. No branch names a motion, a body or a rig. The [Compiler](../../../compiler/src/internal/staging-compilation/registerStaging.ts) calls it when a report is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The motion before the corrections is laid only where `needsLaid` finds a reader for it and the movement has a correction, a raise or a run.
- Direct calculation: reviewed and applied. The distances, ranges, violations, untested spans and missed events of the play go on into the report.
- Solving: reviewed and applied. No pose, time or force is solved.
- Decomposition: reviewed and applied. Whoever only plays the motion pays for no report.
- Bounds: reviewed and applied. The report uses the ranges that the play has bounded. Two unbounded misses of support are ordered by their lack of friction.
- Simplification: reviewed and applied. The places of left-out statements are prepared once for all findings, and the statements of moved targets are put in a map only when an added frame asks for one.
- Approximation: reviewed and applied. The report itself fits one thing, the ways of frames in the world that [StepPlaying.ways](../../src/internal/way-playing/wantedWays.ts) gives. A way in a frame that rests is moved exactly. One in a frame that moves is fitted within the tolerance of the staging, and [boundWay](../../src/internal/way-playing/boundWay.ts) bounds its error at every second from the cubics of the way and the rates of its frame. That covers frames of links, a common mass, an aim, a mean and a projection, and frames of the bases or on a loose part through their tracks. A piece that needs a shorter part for its bound is halved. Where the law of the frame can jump, or halving ends first, the piece is compared with the law itself at three seconds. [fitMotion](../../src/internal/curve-writing/fitMotion.ts) then tells that time as an `undecided` warning, which `reportPlayed` puts among the findings of the report. So no distance to such a way is given out as proved. Everything else is measured on the played motion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The report takes the statement reads, distances, ranges, violations and untested spans of the play and calculates none of them again. [isLaidMotion](../../src/internal/staging-playing/isLaidMotion.ts) finds where the motion itself is the one before the corrections. `bindWeights` weighs each rig once for the report. The [Compiler](../../../compiler/src/internal/staging-compilation/registerPasses.ts) records the report and lends the earlier corrections to the next one. Nothing is kept in a module, and playback reads no report.

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.tellRounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[tellRound](../../src/internal/staging-playing/tellRound.ts) writes one warning for rounds that stalled or reached their limit, with the work, the bodies, the interval, the remainder and a witness that names the same rounds in the report. It knows works, not motions, bodies or rigs, and leaves the form of a finding to `AutoMovieKinematicsFindingPlacing.write`. [tellMissed](../../src/internal/staging-playing/tellMissed.ts) and the [Compiler audit](../../../compiler/src/internal/audit/auditStagings.ts) call it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. It runs only for rounds that did not settle.
- Direct calculation: reviewed and applied. The text is written from the numbers of the round.
- Solving: reviewed and not applicable. Nothing is unknown.
- Decomposition: reviewed and applied. The report and the audit share one writer.
- Bounds: reviewed and not applicable. The remainder is told as it is.
- Simplification: reviewed and applied. The bodies are written as one JSON list, so names with a comma stay apart.
- Approximation: reviewed and not applicable. Each number keeps its value. JSON has no infinity, so an open limit of a reserve is written by its name and stays apart from a missing one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

It keeps nothing, prepares nothing and reads the numbers that the round has already found. Equal rounds give an equal witness, so a finding of one edition is known again in the next. Playback does not call it.

- satisfied: true
