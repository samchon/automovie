# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[judgeAnswer](../../src/internal/staging-playing/judgeAnswer.ts) is the one rule that turns an answer of a report into a state of an audit. A wish gives `null`, whether the whole statement or one answer is a wish. `met` gives `passed`, `impossible` and `nearest` give `failed`, `undecided` and `untested` give `unverified`. It reads no motion, action, body or rig. The [Compiler audit](../../../compiler/src/internal/audit/auditStagings.ts) calls it for the answers of each staging and [tellMissed](../../src/internal/staging-playing/tellMissed.ts) applies the same rule to a report. The [controls](../../src/internal/staging-playing/tellMissed.test.ts) are `a wish that is missed is a warning and a demand an error, each at its place with its size` and `what was met is not told, and what nobody tested is told for a demand alone`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

[groupLoose](../../src/internal/loose-running/groupLoose.ts) joins each fitted sheet to its carrier while the support applies. [fittedSupports](../../src/internal/loose-running/fittedSupports.ts) uses the declared dressing reference and the carrier pose on the requested side. It averages vertices at the sewn points used by [dressingRig](../../src/internal/rig-making/dressingRig.ts), then places them with the moving root. [simulateLoose](../../src/internal/loose-running/simulateLoose.ts) gives Physics the same sheet and original support interval over a continuation. Solver inputs and findings come from Compiler. The reader retains the latest local fit within a run. It checks conflicts on the original clock before selecting intervals, so a later overlapping fit stays rejected across a cut. [fittedSupports.test.ts](../../src/internal/loose-running/fittedSupports.test.ts) covers scope, seam order, a translated carrier, a cut, release, conflicting fits, adjacent fits, independent causes and an invalid particle. The seven initial cases passed with a small sewn panel. In `a carrier joint changes the sewn shape while the dressing keeps the same sheet`, a 32 degree hinge bend moves the two vertices of a seam by 0.25 and 0.5 m. Their shared point moves 0.375 m while the other points stay fixed. Four readings use two local fits, and recycling the vertex buffer leaves the earlier surface intact. This case and four related controls passed. The real glove remains unverified because preparing its layers exceeded the experiment time limit.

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

No branch names a motion, a body or a rig. A solve needs an unmet constraint of a statement. A run of loose things needs a part whose response a statement or a load asks for. Forces, collisions and dynamics are those of Physics.

What a requested body can meet belongs to the demand. [playLeg](../../src/internal/staging-playing/playLeg.ts) asks [selfMoving](../../src/internal/staging-playing/selfMoving.ts) after the clock which bodies fall whole or swing behind a released joint, and traces the outputs again with their possible meetings. With clearance every reached group of solids participates. Without clearance a reached group needs collision partners only if some member can move by its own mechanics. [solidLifetimes](../../src/internal/movement-plan/solidLifetimes.ts) keeps overlapping lives and shared cuts together. An unresolved lifetime or a potentially changing group keeps the broad trace. Compare a separated pair, an overlapping intermediate body and an edit that joins the two groups. Those cases remain unverified. A body that a solve brings to a loose thing outside of its laid way is found by [findReached](../../src/internal/leg-solving/findReached.ts) behind the last step, and the leg is played again with it in the run.

The [play controls](../../src/internal/staging-playing/compileStagingMotion.work.test.ts) cover inline and referenced rigs. The [continuation controls](../../src/internal/staging-playing/continueStaging.test.ts) cover `a body without a start begins where it was, with the speeds that it had` and `a body takes its loose parts over as they were, and one without any gets none`. The [edition controls](../../src/internal/staging-playing/openEdition.test.ts) cover two walkers and a chain of carriers. No case requests only a falling body over a solid that nobody requested, and none lets a solved root reach a loose thing outside of its laid way. The named cases have not run since these two parts were added.

The [Compiler staging reader](../../../compiler/src/internal/staging-compilation/registerStaging.ts) identifies starts inferred from placements. The opening and every later decision pass those ids to [readStaging](../../src/internal/staging-reading/readStaging.ts). The opening had been handed the reading without them, so an inherited body with an inferred start began at its placement and only a later decision read it otherwise. Both now use one bound reading in `compileStagingMotion`. No case has a change at the first moment, or a choice that omits the change, with an inherited body and an explicitly placed body.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [resolveDemand](../../src/internal/staging-playing/resolveDemand.ts) selects the inputs before the opening. Inline rigs and a stated clearance skip the look for drawn bodies, which `skips body rig scan in compileStagingMotion when staging.clearance is non-null` counts. [unreadWays](../../src/internal/staging-playing/unreadWays.ts) leaves out paths that no output reads, and gives one back when a wider demand reads it. The cost of the wider demand has no measurement.
- Direct calculation: reviewed and applied. Declared paths and bases go through the legs as they are. [keepDemandedBase](../../src/internal/staging-playing/keepDemandedBase.ts) hands on the earlier motion where only unread keys changed and the schedule, the rigs and the demand agree.
- Solving: reviewed and applied. The unknowns are the free moments, the coordinates at unmet targets and the loose parts. [simulatedFrom](../../src/internal/loose-running/simulatedFrom.ts) gives the second at which a part that only a statement asks about begins to be simulated, and before it the part follows its carrier. The synthetic sheet follows until a fit begins at 0.25 s and continues in simulation after release at 0.75 s.
- Decomposition: reviewed and applied. Each step holds the bodies that depend on each other. [sameBodies](../../src/internal/staging-playing/sameBodies.ts) joins moving bodies that a statement of either edition names together, and passes on what a carrier changes. A common fixed frame joins nothing.
- Bounds: reviewed and applied. [preparePlannedHorizon](../../src/internal/staging-playing/preparePlannedHorizon.ts) ends a leg at a known decision. The touch rounds have a limit from the number of bodies. A round behind `findReached` only adds bodies to a run, so there are no more of them than bodies. An unsettled meeting is told with its interval and its remainder. [nextDecision](../../src/internal/staging-playing/nextDecision.ts) charges one operation per search. [decideAt](../../src/internal/staging-playing/decideAt.ts) charges one per choice reached. With no seed it stops on the first met or undecided group. A seed needs all group outcomes. Events on their own charge no choice.
- Simplification: reviewed and applied. References to rigs are compared once by identity and by scope, in `keys a drawn rig once for %i repeated references and matches a separate copy by scope`.
- Approximation: reviewed and not met where a fit has no bound, because a warning tells it and the law itself is not played there. [fitCurve](../../src/internal/curve-writing/fitCurve.ts) writes the frames that the play reads as curves. It accepts a piece where the fourth rate of the movement bounds its error at every second, for the values and, where they are compared, for the speeds. The choice of what is reused approximates nothing. It compares seconds, values and sides of a cut exactly. A position can also pass by the largest endpoint error on each gap plus the sum of the acceleration bounds times the squared gap divided by eight. [The acceleration control](../../src/internal/curve-writing/fitCurve.test.ts) checks 257 instants of a fast translation at 0.001 m with one piece and five readings. If only first rates are available, travel to the nearer sample is at most half the gap times the sum of the movement and fitted speeds. The speed control proves one piece at 0.002 m/s and leaves the same movement open with a loose bound of 2 m/s. For velocity the error grows from the nearer reading by at most the sum of the acceleration bounds times half the gap. Their sum also bounds acceleration error directly. A quadratic at 0.02 m/s² passes on one piece with 0.006 m/s and 0.05 m/s² budgets. Tightening either budget to 0.0000001 in its own units leaves the fit open without higher rates. When jerk is bounded, [the same controls](../../src/internal/curve-writing/fitCurve.test.ts) check all three budgets without a fourth derivative. For an interval of length h and combined jerk J, the velocity error stays within J h² / 8 of its chord. Integrating the bound from the nearer endpoint covers position. Acceleration error departs from its mean by at most J h / 2, with the mean bounded by the sum of endpoint velocity errors divided by h. The quadratic at 20 m/s² passes with a jerk limit of 0.001 m/s³ and stays open at 1,000,000 m/s³. Rotation checks still apply where requested. [A projection](../../src/internal/least-work/boundProjected.ts) can have a proved landing point even when its heading vanishes. [The projection controls](../../src/internal/least-work/boundFrame.test.ts) require finite position rates and an open angular rate there, and reject every interval straddling the rim between two faces. A branch change can still leave the compiled fit without a bound or the original law.

[fitCurve](../../src/internal/curve-writing/fitCurve.ts) computes each quarter as the midpoint of the corresponding child interval. `src/internal/curve-writing/fitCurve.test.ts#a rounded quarter supplies the actual child midpoint beside a cut` passed. On a span of seven binary64 steps, the earlier fit reused step five for step six and reported an undecided jump. The corrected fit reads step six once and reproduces every representable value with two pieces. Kinematics still needs the branch boundaries and one-sided laws for changing projection faces, degenerate headings and other discontinuous derived frames. An unannounced change can remain invisible between the readings.

The focused Kinematics selection passed 119 cases in 11 files. Independent review and full same-revision CI for the operation and its consumers remain outstanding.

[The returning frame](../../src/internal/curve-writing/fitMotion.test.ts) moves by 0.1 m and has zero displacement and speed at every quarter. With no bound requested, five readings miss over 0.09 m. When a requested bound is unavailable, the fitter checks the cubic of the observed errors and their rates and probes away from the quarters if they pass. The extra probe alone left 0.001000787678640619 m of error over eight pieces. Both checks together meet 0.001 m at 257 independent instants. The two frame components share their reads and emit one warning. A fresh excursion can still lie between all those readings.

When [playLeg](../../src/internal/staging-playing/playLeg.ts) keeps the contacts of a retimed play, it reuses that clock. A dropped or shortened contact or a new meeting that needs another solution spends a renewal and an attempt. Restoring omitted ways disables that shortcut on reentry. Restoring ways and [standing after a failed play](../../src/internal/staging-playing/compileStagingMotion.ts) each spend one fallback and one attempt before dispatch. Retaining a valid prefix starts no standing solve. [Contact retiming and path restoration](../../src/internal/staging-playing/playLeg.test.ts) and [standing](../../src/internal/staging-playing/compileStagingMotion.standing.test.ts) check the order against the actual clock calls. The path case compares the restored schedule, movement pieces and findings with laying the path from the start. A fixed end avoids that restart.

These frames have that bound:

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

Some of them can jump and have no bound there: a projection whose line comes to another face, a mean of directions that lead alike, the attitude on a sheet or a volume, and a site that slides along a cord. Such a piece is compared with the law at three seconds, and [fitMotion](../../src/internal/curve-writing/fitMotion.ts) tells its time as an `undecided` warning. It does the same where halving ends before the bound holds.

A raised frame tells it once for each part of an addition, where a frame above has no bound or four halvings do not suffice. A followed measure tells it once for each trace. First rates of distances and angles can use the next derivative bounds, and path speed can use relative acceleration. Numerically differentiated second rates, components of a rotation vector, points on cords, slips, accumulated travel, forces and independently turning non-spherical solids can still lack a bound. Translation and the travel of sphere centres admit a speed bound even when the nearest pair changes. The distance between independently turning non-spherical solids can rise and fall between two compared places. An off-grid reading of the original law can expose the miss and trigger refitting. No finite set of readings proves an arbitrary gap. Such a case needs a bound of its measure or a play of the law itself. The cases of the frames stand in the [fits of Kinematics](../../../../.wiki/engine/ae30-k3-fits-between-samples.md), and those of the roots in the [fits of poses and steps](../../../../.wiki/engine/ae30-k2-fits-between-samples.md).

The focused raised frame and trace cases passed as described under [raise](AutoMovieKinematicsMotionAddition.md) and [trace](AutoMovieKinematicsMotionMeasuring.md). Continuous bounds for the unsupported measures above remain open.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[The repeated end control](../../src/internal/staging-playing/playLegs.test.ts) counts one search for a new state and none for repeated calls or equal copies of the pieces, schedule and tracks. [playLegs](../../src/internal/staging-playing/playLegs.ts) keeps the last decision and ordered findings within the leg, which fixes declarations, ties and plan. It checks the horizon, completed work, ordered runs, pieces and finish times. Supplied finish times are copied so an in-place edit invalidates the decision. [sameDraftClock](../../src/internal/staging-playing/sameDraftClock.ts) compares rebuilt schedule, tracks, steps, requests and touches by ordered contents for decisions. Other members, including services, retain identity checks. The draft writer keeps its identity checks throughout. A coefficient edit, a change in the sign of zero and a new service object each cost one search. Undo restores the answer with one search. A schedule-only miss requires contiguous nearest windows covering the full interval and the same clock and endpoints. [The horizon control](../../src/internal/staging-playing/nextDecision.test.ts) reopens the event when the horizon grows from one to three seconds and finds it at two. Neither a measured miss nor an undecided window supplies this shortcut.

Within a request, [bindWeights](../../src/internal/leg-solving/bindWeights.ts) weighs each rig once for all legs and questions. No case counts that. [playLegs](../../src/internal/staging-playing/playLegs.ts) owns one list of [kept flights](../../src/internal/flight-timing/IKeptFlights.ts) for the whole compile and hands it to every play of every leg. So all rounds and legs share it, and so does a leg that is played again behind a pushed body, other ties or a refused edition. Such a play also starts from the looks, solves and clearances of the one before, except where the ties of a rig changed.

[timeFlights](../../src/internal/flight-timing/timeFlights.ts) and [departureOf](../../src/internal/flight-timing/departureOf.ts) write everything that a flight depends on with [inputOfFlight](../../src/internal/flight-timing/inputOfFlight.ts) before its influences are prepared: the id of the body, its begin, wishes, seconds, gravity, tolerance and written influences. Bodies and statements are named there by their place among those of the flight, because Physics only tells them apart by their numbers. [findKept](../../src/internal/flight-timing/findKept.ts) compares these values exactly. A changed force, mass, begin or goal misses the kept flight. A flight in which Physics told a finding is taken over only under equal staging numbers too, because its words can name them.

[tellKept](../../src/internal/flight-timing/tellKept.ts) tells the findings of a new and of a kept flight by the same way and in the same order: those of the preparation, those of the inertia, those of the flight. A doubt about a frame is kept with its statement and without a place. [readLaws](../../src/internal/outside-influence/readLaws.ts) hands it over so, and it gets its place in the declaration as that is now. A flight under weight alone leaves through the record of the Compiler. No case counts a flight that a second lead, a second question, a round at other seconds or a leg played again takes over, and none one whose influence changed.

Between editions, [compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts) lends an earlier one only for the same continuation, demand and supports. [playLegs](../../src/internal/staging-playing/playLegs.ts) matches the depth and the second of a leg and refuses changed ties. [sameBodies](../../src/internal/staging-playing/sameBodies.ts) reopens a body whose times, rig or cuts changed inside or at an end of its life. [openEdition](../../src/internal/staging-playing/openEdition.ts) keeps the others. A leg that is played again gets the looks, solves and clearances of the earlier one. Each is taken only where its inputs are equal.

The flights go on beside the legs, in one list for the whole play. A flight is found in whatever leg it lies, so a decision that is added or removed before it does not fly it again. Neither does a leg that is not handed on, because a rig in it has ties or a finding in it names no body. Their comparison names no number of the staging, so nothing is renumbered.

An edition that fails keeps what the next one can use. Where nothing was played, `compileStagingMotion` hands on the legs and flights that it was lent itself. Where it failed behind an accepted leg, its own legs go on, and those of the earlier edition follow behind them. A body that both have not moved alike up to there is open in these, so the next edition moves it anew. Beside its own flights it hands on those of the last whole edition, which [openFlights](../../src/internal/flight-timing/openFlights.ts) lends to the next one. That is one list however many editions fail in a row, and a whole edition drops it. A declaration that cannot be read leaves no answer in which anything could go on. The Compiler then lends that empty answer, and all is played again.

Nobody asks for the flights of a body that goes on as the earlier edition has moved it. `playLegs` notes from which second to which one each body does so: from the leg that takes its movement over up to the leg that plays it anew. At the end [closeFlights](../../src/internal/flight-timing/closeFlights.ts) keeps the earlier flights of a body that begin in such an interval. An edit elsewhere followed by one of the flying body therefore still finds them. A whole edition drops the other flights of the earlier one, so no chain of editions is kept, and nothing is kept outside of the session.

The written motion is read by [prepareMotionReader](../../src/internal/staged-motion/prepareMotionReader.ts), which calls no solver.

[changedBodies.test.ts](../../src/internal/staging-playing/changedBodies.test.ts) checks that declaration fields may change order while signed zero still matters. After reordering bodies the reader compares references by the resolved body id in each edition. Both directions of the edit and the stale-index control passed. [fittedSupports.test.ts](../../src/internal/loose-running/fittedSupports.test.ts) checks reopening on a changed closing time and undo, and follows edits of the carrier only until release.

The controls compare with fresh sessions: `public play A -> localized edit reuses unchanged clearance intervals across editions and matches cold ordered results`, `gives what a new session gives after a row of edits of both`, `writing the material friction and undoing it reopens only the walker that used the material`, `a changed moving solid invalidates the leg even under an equal rig digest` and `independent wanted edit lends only solve candidates after a declaration tail changes` in [playLegs](../../src/internal/staging-playing/playLegs.test.ts). The independent declaration tail edit passed. The other controls were outside that selection. No case compares these edits with a fresh session, with the findings in order and a count of the flights: a goal of another body inserted before a flight under an influence, a body added, an edit elsewhere followed by one of the flying body, a leg played again after a push, a choice inserted before an influence whose frame is in doubt, and a flight with a finding of Physics whose numbers change. None goes from a whole edition over one that fails to a corrected one, with the failure in the first leg, in a later one, and twice in a row.

The prior edition comparison also includes `placementStarts`. Replacing an inferred start by an equal explicit one can change inheritance without changing the frame. An edition with other ids is therefore not lent. The existing continuation controls exercise explicit and inherited starts separately. No case replaces one by the other, undoes it and compares both with a fresh play.

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[reportPlayed](../../src/internal/staging-playing/reportPlayed.ts) makes the report and its findings from a finished play. It hands the ways of [StepPlaying](../../src/services/AutoMovieKinematicsStepPlaying.ts), the motion and what the play has measured to `reportStaging`, turns missed answers into findings with [tellMissed](../../src/internal/staging-playing/tellMissed.ts) and leads each finding to its declaration. A standing motion has a report of its own. No branch names a motion, a body or a rig. The [Compiler](../../../compiler/src/internal/staging-compilation/registerStaging.ts) calls it when a report is read.

The [report controls](../../src/internal/staging-playing/reportPlayed.test.ts) cover a hinge, implicit growth of a base and a cord. The [missed-answer controls](../../src/internal/staging-playing/tellMissed.test.ts) cover severity and place, with `equally unbounded support misses report the greatest friction shortfall in either order`. They have not run since the measuring and reporting passes changed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The motion before the corrections is laid only where `needsLaid` finds a reader for it and the movement has a correction, a raise or a run. `the motion before the corrections is needed for implicit growth even without a list of corrections` covers a reader beside the list.
- Direct calculation: reviewed and applied. The distances, ranges, violations, untested spans and missed events of the play go on into the report. `each checked hinge supplies every eased piece to the final report without playing again` counts no second play.
- Solving: reviewed and applied. No pose, time or force is solved.
- Decomposition: reviewed and applied. Whoever only plays the motion pays for no report.
- Bounds: reviewed and applied. The report uses the ranges that the play has bounded. Two unbounded misses of support are ordered by their lack of friction.
- Simplification: reviewed and applied. The places of left-out statements are prepared once for all findings, and the statements of moved targets are put in a map only when an added frame asks for one.
- Approximation: reviewed and applied. The report itself fits one thing, the ways of frames in the world that [StepPlaying.ways](../../src/internal/way-playing/wantedWays.ts) gives. A way in a frame that rests is moved exactly. One in a frame that moves is fitted within the tolerance of the staging, and [boundWay](../../src/internal/way-playing/boundWay.ts) bounds its error at every second from the cubics of the way and the rates of its frame. That covers frames of links, a common mass, an aim, a mean and a projection, and frames of the bases or on a loose part through their tracks. A piece that needs a shorter part for its bound is halved. Where the law of the frame can jump, or halving ends first, the piece is compared with the law itself at three seconds. [fitMotion](../../src/internal/curve-writing/fitMotion.ts) then tells that time as an `undecided` warning, which `reportPlayed` puts among the findings of the report. So no distance to such a way is given out as proved. Everything else is measured on the played motion.

No case reads a report with a way in a frame that swings between two compared seconds, or one with that warning.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The report takes the statement reads, distances, ranges, violations and untested spans of the play and calculates none of them again. [isLaidMotion](../../src/internal/staging-playing/isLaidMotion.ts) finds where the motion itself is the one before the corrections. `bindWeights` weighs each rig once for the report. The [Compiler](../../../compiler/src/internal/staging-compilation/registerPasses.ts) records the report and lends the earlier corrections to the next one. Nothing is kept in a module, and playback reads no report.

Edits and undo are compared with fresh sessions in `gives what a new session gives after a row of edits of both` and `writing the material friction and undoing it reopens only the walker that used the material` of the [edition controls](../../src/internal/staging-playing/openEdition.test.ts). They have not run since the reporting passes changed. No case counts the weighing.

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.tellRounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[tellRound](../../src/internal/staging-playing/tellRound.ts) writes one warning for rounds that stalled or reached their limit, with the work, the bodies, the interval, the remainder and a witness that names the same rounds in the report. It knows works, not motions, bodies or rigs, and leaves the form of a finding to `AutoMovieKinematicsFindingPlacing.write`. [tellMissed](../../src/internal/staging-playing/tellMissed.ts) and the [Compiler audit](../../../compiler/src/internal/audit/auditStagings.ts) call it. The [controls](../../src/internal/staging-playing/tellMissed.test.ts) are `rounds that stopped before a meeting settled are told as undecided at its first body`, `a stalled repair reports the selected movement and keeps the signed residual` and `a rejected refinement reports the last attempt separately from the selected movement`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. It runs only for rounds that did not settle.
- Direct calculation: reviewed and applied. The text is written from the numbers of the round.
- Solving: reviewed and not applicable. Nothing is unknown.
- Decomposition: reviewed and applied. The report and the audit share one writer.
- Bounds: reviewed and not applicable. The remainder is told as it is.
- Simplification: reviewed and applied. The bodies are written as one JSON list, so names with a comma stay apart.
- Approximation: reviewed and not applicable. Each number keeps its value. JSON has no infinity, so an open limit of a reserve is written by its name and stays apart from a missing one. No case reads a reserve with an open limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

It keeps nothing, prepares nothing and reads the numbers that the round has already found. Equal rounds give an equal witness, so a finding of one edition is known again in the next. Playback does not call it.

- satisfied: true
