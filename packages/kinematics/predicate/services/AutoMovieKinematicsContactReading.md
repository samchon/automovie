# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.IProps.weigh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The caller owns this function. It gives the masses of the links of one rig in their order. [bindWeights](../../src/internal/leg-solving/bindWeights.ts) hands one over for a compile and [createContext](../../src/internal/motion-measuring/createContext.ts) for a measure. [readSupports](../../src/internal/least-work/readSupports.ts) hands over the one of its prepared check. [preparePhaseContacts](../../src/internal/mass-movement/preparePhaseContacts.ts) asks it in two places. A frame on a common mass needs the masses of its group, and a driven axle needs the inertia of its wheel. The function gets a rig alone, so it knows no motion, action or character.

The owner tells which masses are assumed. A compile tells them where it finds its [mass groups](../../src/internal/mass-leading/findMassGroups.ts). A measure of its motion does not tell them again. Without `weigh`, the read owns the weighing and tells the assumed masses itself. [weighedBodies](../../src/internal/mass-movement/weighedBodies.ts) lists the bodies that the frames of a relation weigh over the phase. The read gives the findings of [assumedMasses](../../src/internal/mass-leading/assumedMasses.ts) once for each of them. It adds the body of a wheel only where the force of its axle is bounded. A rig that states every mass gives no such finding.

No case covers the warnings of a read without `weigh` yet. The wheel and ground cases passed in a focused run. The warnings remain unverified.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Nothing is weighed for a relation whose frames lie on no common mass and whose axle is not driven. A mass frame needs its carried bodies for the motion knots even with a supplied weigher. Only a reader that weighs for itself merges the two ordered lists for warnings.
- Direct calculation: reviewed and applied. The mass, the center and the inertia of a link are sums over its stated mass or its solids. [prepareWeights](../../src/internal/tree-sweep/prepareWeights.ts) reads them from the rig.
- Solving: reviewed and not applicable. A weighing has no unknown.
- Decomposition: reviewed and applied. The masses belong to the rig and do not change with a second, a pose or a phase. The common center of a group is composed from them for each pose.
- Bounds: reviewed and applied. One read weighs each rig object once at most. The list of bodies reads each source frame once for every phase that a delay reaches back into.
- Simplification: reviewed and applied. `weigh` saves one weighing of every such rig in each further read of a request. No timing exists for the present source.
- Approximation: reviewed and applied. The masses are used as they are given. A mass that the rig does not state is assumed from its solids by the rule of [assumedMasses](../../src/internal/mass-leading/assumedMasses.ts), and it is told as a warning.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function has to give the same answer for the same rig object. [prepareWeights](../../src/internal/tree-sweep/prepareWeights.ts) keeps one answer for each rig object in the closure of its caller. An edited rig is another object and is weighed again. There is no global cache.

A compile, a measure report and a prepared check each share one weigher over all their reads. A read without `weigh` keeps its own weigher in its phase reader. [prepareContactMotions](../../src/internal/mass-movement/prepareContactMotions.ts) shares one over all contacts of a `MassMovement.move`. [prepareContactTransport](../../src/internal/mass-movement/prepareContactTransport.ts) makes one for a transport that was copied as data. Playback reads no contact, so it weighs nothing.

- satisfied: true

# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareContactReader](../../src/internal/mass-movement/prepareContactReader.ts) returns a reader of one phase for a caller that asks at many of its seconds. It reads neither the schedule nor a relation before the first question. The first question builds one [preparePhaseContacts](../../src/internal/mass-movement/preparePhaseContacts.ts), which selects the relations between the borne bodies and anything else in the order of the staging. No branch names a motion, action, character or rig.

Places that a relation lets rest come from `AutoMovieKinematicsContactPlacing` through [prepareRestingValues](../../src/internal/mass-movement/prepareRestingValues.ts), with their findings. Frame operations belong to Geometry and prepared solids to Physics. The only solve is that placement, and only for a component that rests and has no value.

`src/services/AutoMovieKinematicsContactReading.test.ts` covers a tracked machine, a sliding box, a wheel and a hinged table. The case `prepare lazily prepares one phase once across N=8/16 reads, skips slips when slips:false, and matches fresh across edit and restore` separates the construction of the reader from its first use. The focused plant checks cover direct and transported readings on both sides of a cut.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A reader that is not asked builds nothing. A phase in which no relation bears returns its findings without placing a body. The named case counts no access to the schedule before the first question and one build after 8 and 16 of them.
- Direct calculation: reviewed and applied. A contact on a bearer that does not move is returned as it is stated. [moveContactBearer](../../src/internal/mass-movement/moveContactBearer.ts) takes a pure shift from the curve of the bearer and fits nothing.
- Solving: reviewed and applied. The written curves give the pose at a requested second. When slips are requested, [findSlipRuns](../../src/internal/mass-movement/findSlipRuns.ts) also searches for changes of motion. The time tolerance controls refinement of a detected bracket. It cannot reveal every event between samples.
- Decomposition: reviewed and applied. The relations, frames, knots and slip readings on the fixed grid depend on the phase alone and are shared. The outline and the direction of a slip also depend on the second that is asked, and they are found for each one.
- Bounds: reviewed and applied. The bounds are those of `AutoMovieKinematicsContactReading.read` below, because both use the same phase reader. Preparation adds none.
- Simplification: reviewed and applied. For N questions the lists of relations and spans are built once instead of N times. [placeRelationSide](../../src/internal/mass-movement/placeRelationSide.ts) places only the bodies on which a frame depends. No timing exists for the present source.
- Approximation: reviewed and not applicable. Preparation itself fits nothing. Each answer is the one that `read` gives at the same second, side and phase. In `src/internal/mass-movement/preparePhaseContacts.test.ts`, the pin that pitches and rolls compares the four level corners and the single lowest corner with the transported contact. The remaining point can transmit no twist.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareContactInputs](../../src/internal/mass-movement/prepareContactInputs.ts) keeps the curves by body, the holder relations by phase, the earliest placements, the resting values with their findings and the surface geometry within one movement and schedule. [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) supplies these inputs to both the full phase and instantaneous readers. Each phase keeps its own sweep masks and one-sided readings. Held frame results include their warnings. A delay still follows the requested second.

[listSurfaceShapes](../../src/internal/mass-movement/listSurfaceShapes.ts) shares decomposition of local patches and the terrain boundary within a reader. A convex window away from holes uses clipped terrain. Other windows filter the triangles of the full terrain by their horizontal extents, so preparing a concave ground can still cost a full tessellation. Each call applies the current pose and height tolerance.

The returned closure holds the one phase reader. That reader keeps frame spans, resting places, placements, slip readings and axle results. [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) uses the same phase reader and keeps one for each phase, borne group and choice about slips. All of them share the weigher of the measure context, so a report weighs each rig once. An instant and its two sides are separate questions.

An edited schedule, movement or relation needs a new reader. The named case compares an edit and its restoration with fresh readings. Contacts are read while a motion is compiled or measured, and playback of the written curves does not read any. There is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[readMassContacts](../../src/internal/mass-movement/readMassContacts.ts) turns each relation between the borne bodies and anything else into one contact, with its corners, normal, friction, limits, movement, slides and axle. The mass passes and the compiler ask here through `passes.readContacts`, and [readSupports](../../src/internal/least-work/readSupports.ts) asks for the supports of a body. No branch names a motion, action, character or rig.

A relation that is open in all three translations transmits no force and is left out before its outline is read. A side whose place nobody can tell gives no contact and a `missing` finding. Two sides that do not lie on each other give a `conflict`.

These cases of `src/services/AutoMovieKinematicsContactReading.test.ts` mark the limits on unrelated rigs.

- `a machine stands on both tracks before its own place is known`
- `a flight has no contact and is no error`
- `a hollow outline bears only where it is`
- `two edges press where they cross, and along their overlap when they are parallel`
- `a frame between two others may be borne, and one between both sides has no side`

The cases have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Slips are traced only for a contact with a finite friction whose `hold` leaves a direction along the plane open, bounded or changing, over a phase that lasts, and not with `slips: false`. A contact between sites asks for no solid. The case `a way within twice the tolerance is no slip, nobody tells one who does not ask, and a direction that is open says nothing` covers the skipped trace.
- Direct calculation: reviewed and applied. [outlineContactArea](../../src/internal/mass-movement/outlineContactArea.ts) clips the two outlines at the second that is asked. [readContactForces](../../src/internal/mass-movement/readContactForces.ts) evaluates a stated load at its side without cutting the curve.
  - For two planted patches [preparePhaseContacts](../../src/internal/mass-movement/preparePhaseContacts.ts) takes the relative location from the first touch unless the relation already gives the rest. A held zero yaw remains zero. [placeContactAt](../../src/internal/mass-movement/placeContactAt.ts) applies the site offset after resolving the allowed turns. A moving patch over ground is cut again against its triangles, including holes. A cut with no common area supplies no pressure. A wheel retains its rolling law. These are bounds on the area that can press at one instant. They do not certify that a whole pad fits over an interval.
- Solving: reviewed and applied. [findSlipRuns](../../src/internal/mass-movement/findSlipRuns.ts) brackets a change of speed against the rest threshold. A reversal between two fast readings has a single crossing of the component along the incoming direction in the fitted description. The two directions use the nearest fast readings on their own sides. A bracket that cannot shrink on the representable clock leaves a missing reading. A sequence of slow samples between slides can still form a rest.
- Decomposition: reviewed and applied. [relationBodies](../../src/internal/mass-movement/relationBodies.ts) lists what a frame depends on now, apart from what is held or delayed. [listContactSpans](../../src/internal/mass-movement/listContactSpans.ts) carries the cuts of a delayed source to the clock of the phase. It also splits an entry in which a link comes off, so the bound of a side follows the body before that second and the link after it. `a side on a link that comes off is as fast as the body at %d m/s before and as the link at %d m/s after` in `src/internal/mass-movement/listContactSpans.test.ts` checks this and has no run.
- Bounds: reviewed and applied. [fitContactWay](../../src/internal/mass-movement/fitContactWay.ts) checks joint turns against 180 degrees per piece. Ordinary fitting stops at the time tolerance or 16 halvings. When the sampled fit and turn check pass but the distance or angle bound remains open, `emit` limits this proof search separately to four halvings and 16 unmet bounds. A slip counts from twice the distance tolerance. The eight halvings for slip classification in [findSlipRuns](../../src/internal/mass-movement/findSlipRuns.ts) are separate from the search for a transition within a bracket.
- Simplification: reviewed and applied. A load that is read at an instant is not read again with the slides. Two frames of the fixed slip grid serve every anchor. No timing exists for the present source.
- Approximation: reviewed and applied.
  - The movement of a bearer that turns is fitted by cubics. Where [prepareContactRemainder](../../src/internal/mass-movement/prepareContactRemainder.ts) bounds the fourth rate of the frame, a piece of length `h` is accepted only if that bound times `h^4 / 384`, the turned arm and the rounding stay within a tenth of the tolerance. Otherwise an `undecided` warning is told. Pressure does not use the fit. [prepareContactTransport](../../src/internal/mass-movement/prepareContactTransport.ts) evaluates the original frame at the second and side that are asked.
  - Before ending a proof search for span length `h`, `fitContactWay` reads the frame at `t0 + h sqrt(2) / 4`. A miss there resumes ordinary fitting with the proof depth reset. Agreement at this extra sample cannot prove the interval. When the bound remains open at the limit, `keep(true)` retains the `undecided` warning and the frame law in `transport`. The limit can increase the number of spans that use that fallback. `src/internal/mass-movement/fitContactWay.test.ts` covers the distinction between a straight fitted path and a proved one. No run establishes the effect of the new limit.
  - The slip of a face is read at both ends and the middle of a part. [boundSlipBend](../../src/internal/mass-movement/boundSlipBend.ts) bounds its third rate `M` by the rates of both frames. The slip leaves the quadratic through the three readings by at most `M h^3 / (72 sqrt 3)`, and that quadratic is at most 5/4 of the greatest reading. A part is halved until its rest, its direction or its short way follows from these bounds. A part that stays open is told as `undecided`, and its contact keeps friction at rest.
  - In `findSlipRuns.part`, a safeguarded midpoint or zero denominator discards the weights from the preceding Illinois secant steps. The next step uses the measured margins at both ends with the side and midpoint counters reset. This changes how the search chooses a second inside a bracket. The earlier endpoint and reversal findings in `src/services/AutoMovieKinematicsContactReading.test.ts` and `src/internal/mass-movement/findSlipRuns.test.ts` have no new result.
  - The slip of a round side over a plane is halved by the same rule. [boundRollingBend](../../src/internal/mass-movement/boundRollingBend.ts) bounds the rate of the middle of the surface and the turn across the arm from there to the touch. [prepareRollingBend](../../src/internal/mass-movement/prepareRollingBend.ts) takes the turn of a wheel about its own axle from the curve of that coordinate and the rest from the link that carries the axle. A wheel that rolls evenly on a level way therefore has a bound of 0.
  - Where a round side has several points or a disc, its rates bound how long the touch surely stays on the lowest point, and how long the disc surely keeps its lean. A part that lasts longer has no bound yet and is halved. A ball over a ball follows the normal between both centres in the same way.
  - A stretch without a bound asks its parts for theirs, so one bad second does not leave the rest of a stretch open. [readSpanRates](../../src/internal/mass-movement/readSpanRates.ts) tells a frame whose shorter parts can have rates from a frame that has none.
  - No bound follows the touch between any other two curved surfaces, or a frame that a rule places without rates. None begins at a second at which several points are equally low or a disc lies flat, unless the turn moves neither. The slip is then read at three seconds of each piece, or at nine where one of these moves. The same `undecided` warning is told, as it is where eight halvings do not suffice.

The bounds follow from the product rule. These cases of `src/internal/mass-movement` compare them with movements whose rates are known, with selected checks only.

- `findSlipRuns.test.ts` finds slides that lie between the places that are read, proves a rest from three readings and tells one without a bound as open. It also checks the bound of a face for two frames that shift and for one that turns.
- `boundRollingBend.test.ts` checks a rolling wheel, a ball whose centre goes round an axis, a ball round another one, a bar whose lowest end changes and a disc that leans.
- `fitContactWay.test.ts` fits the same straight way of a frame on a link and of one on a common mass. Only the second one has no remainder bound, and only it is told as `undecided`.

[completeSide](../../src/internal/mass-movement/completeSide.ts) extends the moving bodies after selecting the bearing side. A carried body moves the common centre even when the named body rests. The case `a contact on a common mass is read again where only what that mass carries moves` in `src/internal/least-work/readSupports.test.ts` checks the two changed spans and reuse on both sides.

The case `src/services/AutoMovieKinematicsContactReading.test.ts#a box that whirls round within a moment may slide unseen, which is told, and one that does not turn may not` follows the warning of an open slip through `read`. It has no run on these changes.

[readSpanRates](../../src/internal/mass-movement/readSpanRates.ts) searches the ordered ends from [listContactSpans](../../src/internal/mass-movement/listContactSpans.ts) by halves. It asks the first span ending at or after the requested end, provided its start covers the other endpoint. A point at a knot uses the preceding span. A crossing or missing bound returns no proof. A bound that needs subdivision requests a shorter interval. [preparePhaseContacts](../../src/internal/mass-movement/preparePhaseContacts.ts) and [prepareRollingBend](../../src/internal/mass-movement/prepareRollingBend.ts) use the same rule. This changes the search cost per subdivision from a linear walk to a logarithmic lookup. No operation count on the changed path has run.

[traceContactSlides](../../src/internal/mass-movement/traceContactSlides.ts) and [readContactPass](../../src/internal/mass-movement/readContactPass.ts) use [drawStraight](../../src/internal/mass-movement/drawStraight.ts) for a sampled direction. It checks both quarters and the middle and passes matching quarter readings to the children. A jump with two observed constant sides inside the time tolerance is split at the first representable second of the new value. The samples alone do not exclude a change between them. A remaining miss, an absent value or an unresolved change between adjacent seconds gives no curve. Both `src/internal/mass-movement/drawStraight.test.ts#a jump that nobody named ends at the shortest piece, and what cannot be read has no curve` and `src/internal/mass-movement/drawStraight.test.ts#an unnamed jump between adjacent seconds is undecided` failed on the preceding source. Neither has run on the changes.

`src/services/AutoMovieKinematicsContactReading.test.ts#a box slides until it comes to rest, its contact goes with it, and behind that it holds` returned a slide ending at 0.997 s instead of the knot at 1 s on the preceding source. `src/internal/mass-movement/findSlipRuns.test.ts#one that turns round is two, without a rest between them` and `src/internal/mass-movement/findSlipRuns.test.ts#smooth slip transitions converge within time tolerance in far fewer reads than bisection` also found separate endpoints on a reversal. These cases remain unverified on the changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one phase reader. It weighs the links of each rig at most once through [prepareWeights](../../src/internal/tree-sweep/prepareWeights.ts), for the inertia of an axle and for every frame on a common mass. A request that has weighed them already hands its weigher over as `weigh`. [bindWeights](../../src/internal/leg-solving/bindWeights.ts) does so for a compile and [readSupports](../../src/internal/least-work/readSupports.ts) for a prepared check. The owner of that weigher tells which masses are assumed. A read without `weigh` tells them itself, once for each body that [weighedBodies](../../src/internal/mass-movement/weighedBodies.ts) lists or whose axle passes a bounded force on.

A caller with many seconds uses `prepare` or shares the phase reader, as [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) does. The carry, the pressure and the measure of a load find the active slide through the same [findSlide](../../src/internal/mass-movement/findSlide.ts), so none of them has its own rule for a cut.

[preparePhaseContacts](../../src/internal/mass-movement/preparePhaseContacts.ts) takes the phase start only when the second is omitted. It forwards the side of the cut and reuses each entry's movement source with its tolerance. The first transported frame takes the [declared bodies](../../src/internal/least-work/declaredBody.ts) without the injected solid readers. The phase shares that staging across fits. A data copy retains the exact law and drops the local reader. `src/internal/mass-movement/fitContactWay.test.ts#a copied contact keeps its frame law without retaining the surface readers` compares both cut sides with the prepared law. This case passed. The integration check with a stored mass request remains open.

[contactChanges](../../src/internal/least-work/contactChanges.ts) compares the stated contact, the placement and the source frames, so an edit renews only spans in which one of them differs. The case `moving friction anchors share fixed slide samples in either reading order` in `src/internal/mass-movement/preparePhaseContacts.test.ts` compares both orders of reading. The case of `prepare` above compares an edit and its restoration with fresh answers. The findings stand in the order of the relations. There is no global cache, and playback reads no contact.

- satisfied: true
