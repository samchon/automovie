# src/services/AutoMovieKinematicsMassMovement.ts#AutoMovieKinematicsMassMovement.move

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[moveCommonMasses](../../src/internal/mass-movement/moveCommonMasses.ts) moves the common mass of each group of bodies over its contacts, through the air, on a pivot or on what carries it, and writes the load that the contacts bear. Its inputs are phases, contacts, pushes, holds, wishes and the two end states. No branch names a motion, action, character or rig.

The [compiler](../../../compiler/src/internal/staging-compilation/registerPasses.ts) records the operation as `passes.moveMass`, and [moveMasses](../../src/internal/mass-leading/moveMasses.ts) is its production caller. That caller reads the inputs from the staging.

- [findMassGroups](../../src/internal/mass-leading/findMassGroups.ts) gives the groups and holds, and [weighPhase](../../src/internal/mass-leading/weighPhase.ts) the contacts and loads of a phase.
- [beginMass](../../src/internal/mass-leading/beginMass.ts) and [endMass](../../src/internal/mass-leading/endMass.ts) give the end states, and [wishMass](../../src/internal/mass-leading/wishMass.ts) the wished places with the limits that the statements declare.
- [rootUnderMass](../../src/internal/root-carrying/rootUnderMass.ts) lays the root under the returned centre.

On the target path, [weighTargets](../../src/internal/target-solving/weighTargets.ts) indexes holds by group after finding the mass groups. Its bond and membership queries visit the holds of the requested group. [leadTargets](../../src/internal/target-solving/leadTargets.ts) records body numbers in a set while merging heard and weighed places. If no body arrives at the target second, the walking input is the movement already obtained. An arrival still requires the corresponding change of membership. These changes preserve the physical preview and its findings where requested. They establish no bound on how many previews a whole leg needs.

An unsupported flight without holds can advance directly from its initial state and applied forces. On a supported stretch the pressure distribution can remain unknown even when a centre is given. The fit uses the wishes, borders and friction limits of that stretch. A wish that cannot be met stays missed, and the answer names the relations that stand against it. An invalid group gets no movement and an infinite miss for each wish, and the other groups keep theirs.

These cases of `src/services/AutoMovieKinematicsMassMovement.test.ts` use unrelated laws and bodies.

- `a mass that hangs from one point swings`
- `a sled is slowed by its friction in motion alone, whatever its weight`
- `a push moves a mass on free wheels as if no ground were there, and one across them is held`
- `one movement serves every size and both directions`
- `a mass that joins or leaves in the air keeps the momentum of all`
- `a wish that would tip the bodies over is missed, and names what stands against it`

The cases have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

[leanBase](../../src/internal/mass-movement/leanBase.ts) cuts the base and the common vertical support motion at their combined knots. It subtracts the four deck coefficients from the four height coefficients before finding the lowest clearance. It uses the acceleration of the base in the world for the normal force. Taking the two extrema independently had changed the number of pressure pieces even on a steadily rising deck. [leanMass](../../src/internal/mass-movement/leanMass.ts) also subtracts the lift when it reads the relative height. A deck that turns or moves sideways fails the common lift test in [prepareGroundLift](../../src/internal/mass-movement/prepareGroundLift.ts).

[layMassCourse](../../src/internal/mass-movement/layMassCourse.ts) separates angular knots at the precision of the centre before adding interior pressure samples. A sample close to a knot cannot displace it. [moveCommonMasses](../../src/internal/mass-movement/moveCommonMasses.ts) carries the retained boundaries into the record and [readInstants](../../src/internal/mass-movement/readInstants.ts) selects both sides of a merged turn.

The following cases failed on the preceding source. The changes have no verification run.

- `src/internal/mass-movement/leanMass.test.ts#%i readings on a steadily lifting deck at %s preserve relative height and pressure` compares both directions with rest and counts contact reads after preparation.
- `src/services/AutoMovieKinematicsMassMovement.test.ts#a short turn of the parts keeps the mass continuous at both knots` checks retained knots, positions and velocities at three durations and two masses.
- `src/internal/mass-movement/layMassCourse.feasibility.test.ts#a carried rise of sign %i preserves the fixed reach through the recorded stance` checks pressure and reach together. The positive rise returned an unresolved lift at 0.4 s.

At one corner [limitsOfLoad](../../src/internal/mass-movement/limitsOfLoad.ts) takes the moment along the force. A change of centre can shift the force line but leaves that component unchanged. [exceedsTwist](../../src/internal/mass-movement/exceedsTwist.ts) confirms its sign with an outward interval for the unnormalized dot product. Without force the whole couple remains. The two orientations in `src/internal/mass-movement/limitsOfLoad.test.ts` compare a force line displaced by a metre with a twist of 5 N·m under shear.

- Demand: reviewed and applied. The support solver is built at the first search. Wishes for a departure are added only where a borne stretch goes over into a free one. Where reach changes lift, [changedLift](../../src/internal/mass-movement/changedLift.ts) compares height, speed, loss of contact and pressure displacement over the combined cuts. Only an unresolved change prompts another fit, up to eight refinements. A remaining change gives an undecided finding. The case `a declared flight skips all support planning across %i cold edits` asks for zero solvers and zero programs over 8 and 16 edits. The case `a pressure transfer keeps both declared axes and the entry speed for direction %i and share %s` needs a fit.
- Direct calculation: reviewed and applied. [stepMassDrive](../../src/internal/mass-movement/stepMassDrive.ts) advances flights, slides and swings by their laws. [solveMassLean](../../src/internal/mass-movement/solveMassLean.ts) solves the inverted pendulum over a quadratic path of pressure in closed form. [writeMassRecords](../../src/internal/mass-movement/writeMassRecords.ts) takes the load from the second rate of the written cubic.
- Solving: reviewed and applied. The unknowns are the shifts of the pressure and the slack of the wishes that may yield. [prepareShiftLoads](../../src/internal/mass-movement/prepareShiftLoads.ts) solves connected linear systems where nothing bounds the shifts, and a sparse quadratic program elsewhere. [boundUnilateralFall](../../src/internal/mass-movement/boundUnilateralFall.ts) finds the least change of rates and passing heights together that asks no contact to pull. Where none exists the keys stay, and the measure of the finished movement tells the pull. These calculations construct the course. Reading a finished cubic requires only its coefficients, the second and the side.
- Decomposition: reviewed and applied. [prepareMassConnections](../../src/internal/mass-movement/prepareMassConnections.ts) joins only groups that a hold connects. Bearers are laid before what they carry, and loads are written in the other order. Where a hold reverses, the groups are laid by time and then by their distance from a support.
- Bounds: reviewed and applied.
  - [LIFT_REFINEMENTS](../../src/internal/mass-movement/LIFT_REFINEMENTS.ts) allows eight iterations per refinement loop. This is not a bound of eight fits for an entire call. [settledMassLean](../../src/internal/mass-movement/settledMassLean.ts) bounds the difference of two passes over a whole piece, by `max(D, F)` and `D + w^2 F T^2 / 8`, and stops at a quarter of a thousandth of the tolerance.
  - [leanBase](../../src/internal/mass-movement/leanBase.ts) solves again until each piece presses within a thousandth of the tolerance of the load it was solved for, at most eight more times.
  - The samples of a stretch are limited to 65,536.
  - Whatever a limit leaves open is told as `undecided`, or as `range` for a swing that the clock cannot resolve. Only the adopted course is told.
- Simplification: reviewed and applied. The preview and the final fit of a course share one preparation of its leads. A stretch whose bearers stay the same looks up its graph twice and selects each carried record once, whatever its number of samples. `one stable transfer checks two boundaries and selects one record for %i samples` in `src/internal/mass-movement/prepareMassTransfer.test.ts` counts this for 8 and 16 samples. No timing exists for the present source.
- Approximation: reviewed and applied.
  - On a piece of pressure the centre leaves its cubic by at most `B (w h)^4 / 384`, where `B` is the greater distance from the pressed place at the two ends. The step allows a `w h` of 0.5 and a `B (w h)^2` of three tolerances, so this stays within a five-hundredth of the tolerance.
  - [listSwingSamples](../../src/internal/mass-movement/listSwingSamples.ts) bounds the fourth rate of a swing and spends half the tolerance on the cubic.
  - [writeMassRecords](../../src/internal/mass-movement/writeMassRecords.ts) bounds the terms of a carried moment above the third degree and compares them with the moment that the lift allows. It halves the span where they exceed it.
  - [checkMassReach](../../src/internal/mass-movement/checkMassReach.ts) tests the control points of the written cubics against the reach of each chain.
  - A transfer that misses its limits on the followed curve is dropped for the ordinary fit. Its miss is measured on the written record.
  - Pressure within a support is read at the cuts and samples of the fit. The finished movement is measured by [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts), which bounds the time between readings for contacts at rest and says where its answer rests on samples.

[leanMass](../../src/internal/mass-movement/leanMass.ts) collects the wishes for the closing time in declaration order while visiting each wish once in `listLines`. It takes one reading of `second` per wish in this pass. The work limit in `workBoundsK2.test.ts` is three times the count. This is a source count for that pass. It does not measure the pressure solve or establish that the test passed.

[drawStraight](../../src/internal/mass-movement/drawStraight.ts) captures the middle reading of the current piece before visiting the sample times. It uses that value at the same second and reads the stretch at other seconds. This avoids closing over a mutable piece and does not change the acceptance rule. The step and adjacent-time cases in `src/internal/mass-movement/drawStraight.test.ts` remain unverified on this source.

[leanMass](../../src/internal/mass-movement/leanMass.ts) takes the area centroid of the final pressure hull. The trailing-flight case in `src/internal/mass-movement/leanMass.test.ts` compares the same rectangle with four corners and two extra points at its toe. The places and rates agree on both sides of landing, in stance and at release. The capture point at release stays at the centre. A focused run also passed the stated-root and tipping controls in `findLed.test.ts`, `placeMasses.test.ts` and `findTipped.test.ts`.

One result does not follow from the source and is not claimed here: where the finished loaded walk lands. At a share of 0.85 it missed by 105.280 mm in one recorded run and by 35.280 mm in a later one, with 57.189 mm allowed. The declared limits of a wish reach the pressure fit since then. Two cases with the same seconds, shares and limits part the causes.

- `a pressure transfer keeps both declared axes and the entry speed for direction %i and share %s` in `src/services/AutoMovieKinematicsMassMovement.test.ts` checks the centre that this operation writes. The four cases passed for both directions and both shares.
- `a loaded walker shifts the hips between the same marks at share %s stepping %s` in `packages/motions/src/templates/locomotion/walking/AutoMovieMotionWalk.transfer.test.ts` checks the root and the poses that follow it. `a loaded walker at share %s moves in mirror images from either foot` compares both sides.

Earlier runs also recorded missing support in a stance transition, a running stop, a wall sit and two floor poses, and too much friction demand between two walkers. None of these cases has a run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

After a data copy, [prepareContactMotions](../../src/internal/mass-movement/prepareContactMotions.ts) reconstructs the frame readers. It groups the shared input curves only within the same staging and schedule and keeps each displacement law and interval separate. The lookup and local shape readers stay out of the serialized contact.

One call builds one support solver at most, one ordered clock and one graph of bearers per connected set of groups, and one reader per moving contact. The graph gives the order of the leaders, the mass that they share and the way of the loads. A wished second is read once from the written centre, also where several wishes share it. The caller supplies the mass of each phase. A contact on a common mass can still need link weights when its original frame is read after a data copy.

[sweepMassValues](../../src/internal/mass-leading/sweepMassValues.ts) requests the centre or the momentum action of the posed links for [massAt](../../src/internal/mass-leading/massAt.ts). A rigid turn requests the three angular columns. [prepareMassReaders](../../src/internal/mass-leading/prepareMassReaders.ts) asks for them together with the action once per ordered group, signed second and side. [joinActions](../../src/internal/mass-leading/joinActions.ts) sums in the same order as a full contraction. `src/internal/mass-leading/findMassGroups.test.ts#centre-only mass requests skip both momentum products on reversed groups` compares 8 and 16 bodies with the full maps. `src/internal/mass-leading/prepareMassReaders.test.ts#the inertia of a common mass follows from its reading, without another sweep` compares both results with full maps for a sliding chain.

[moveMasses](../../src/internal/mass-leading/moveMasses.ts) prepares each connected set of groups separately. An impact can change joint rates, pushes and the required motion of the centre. When another arrival has to be settled in the same step, the caller compares the prepared groups, holds, gravity and tolerance with the preceding question for that set. An equal question supplies the same movement and findings. The caller still prepares the question, places the root and reports findings for the current pass. This reuse ends with the step. The compiler separately records calls by unit. `src/internal/mass-leading/findMassGroups.test.ts#editing either a stack or its neighbour reuses the other through undo and playback` compares calls, motion, ordered findings and the report after edits and their undo. It does not measure repeated arrivals.

[weighTargets](../../src/internal/target-solving/weighTargets.ts) separates roots placed by goals from those led by mass once per preview. [isRootSettled](../../src/internal/mass-leading/isRootSettled.ts) requires support through each phase, a stated place at each contact change and no coupled moving partner. A subsequent support miss can still reopen the root. [supportAtRest](../../src/internal/mass-leading/supportAtRest.ts) asks for the first moments of the group with its carried bodies. It uses the same root checks and summation order as the moving load. It does not ask for principal axes or momentum.

[prepareMassInputs](../../src/internal/mass-leading/prepareMassInputs.ts) indexes root wishes, release candidates, joint locks, the sections that take over a root and rest values on demand. At a shared start, [endMass](../../src/internal/mass-leading/endMass.ts) uses the first matching section in source order. The readers of reaches, lifts, contact leads and known paths share one grouping of curves. The placement of a support depends on the body, relation and last known second. A silent preview and a reported pass have separate anchor readings. [prepareMassRecords](../../src/internal/mass-leading/prepareMassRecords.ts) retains both records at a transfer and preserves input order when time runs backwards. The support and pose consumers use the same selected records.

For a known centre, [readMass](../../src/internal/mass-leading/readMass.ts) evaluates the specified cubic and its first derivative at the requested side. [supportsAt](../../src/internal/mass-leading/supportsAt.ts) measures the contact region only for a loaded record with bearing contacts. [placeMasses](../../src/internal/mass-leading/placeMasses.ts) takes that same centre and velocity when the support has been measured. A centre without a support reading comes directly from its curve. When phases meet, both sets of contacts may constrain the pose and only the latest record supplies its centre. An explicit root, a contact meeting, a departure or an impact may still require a separate physical decision.

The relevant cases are `src/internal/mass-leading/placeMasses.test.ts#goals that state the root where its contacts change need no movement of its mass`, `src/internal/mass-leading/placeMasses.test.ts#%i previews need no second support reading after the handover` and `src/internal/mass-leading/placeMasses.test.ts#%i refused and restored handovers keep the centre and only the measured borders`. There is no run on these changes. The four-legged takeoff under `src/internal/target-solving/leadTargets.test.ts` was reported at 4,983 ms in CI job 162201880916 and 232,434 ms in job 163864229312. These are whole-case observations. They do not isolate a cause or establish a saving.

The answer holds finished cubics of the centre and the load. [rootUnderMass](../../src/internal/root-carrying/rootUnderMass.ts) and the written motion use them, and playback reads those curves alone. The same case counts no further call while four seconds are read. There is no global cache.

[prepareTurnBearing](../../src/internal/root-carrying/prepareTurnBearing.ts) reads the pressure area on a fixed base at the same second and side as the load. It uses that one reading for both the added turn and the load alone. The two box sizes in `src/internal/root-carrying/prepareTurnBearing.test.ts` check the change from four corners to one and back at cuts in the attitude curve. The inertia still comes from the pose at the end of the turn.

The turn calculation shares the frame readers of copied patches through [prepareContactMotions](../../src/internal/mass-movement/prepareContactMotions.ts). A disjoint patch supplies no force. A missing frame leaves the turn undecided. Both box sizes also check that a second pad outside its base cannot rescue a turn on the first pad's single corner.

The shared reader takes each distinct body once in request order. The pose already has that order, so each reading passes its bodies directly to the sweep. If a root is missing, the first gap identifies the body before any partial mass is summed. The case `a missing root prevents a partial reading of the common mass` drops the first body of a reversed pair.

Earlier focused runs passed the mass projection controls and the stack edit, undo and playback check. The four-leg takeoff took 4,983 ms in [job 162201880916](https://github.com/samchon/automovie/actions/runs/52434416476/job/162201880916) and 232,434 ms in [job 163864229312](https://github.com/samchon/automovie/actions/runs/52928171777/job/163864229312). Neither figure isolates this operation or identifies the cause. There is no measurement for the revised implementation.

- satisfied: true
