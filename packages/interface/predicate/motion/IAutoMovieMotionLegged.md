# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged

## @evidence contracts/development/common.md#meaningful-documentation

The namespace JSDoc names the reader, when to use the contracts and what to use instead for wheeled entities and people, and the units. It defines a stride so that a change of gait or lead takes effect in the suspension, and states that a flying change swaps all four limbs there.

## @evidence contracts/development/design.md#principled-representation

The props carry only what decides footfalls: the species table, the body it is read at, the course that times and steers the strides, commanded gaits, and the transition lengths. The plan returns the published clock, the strides with their gait, lead, footfalls and pairs, every stance, and the named cues, so code and cut tables read the same facts.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The contracts reuse `IAutoMovieGaitTable`, `IAutoMovieMotionCourse.IPlan`, `IAutoMovieMotionCycle`, `IAutoMovieEntity`, `IAutoMovieMotionGround` and `IAutoMovieMotionEntityPlan` instead of restating them. Planting and swinging a foot belong to the stride kernel, and the pose a movement returns is an entity plan.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IProps

## @evidence contracts/development/common.md#meaningful-documentation

Describes what to plan.

## @evidence contracts/development/design.md#principled-representation

The species data, the body, the course, the commands and the transition lengths are separate fields because each has a different owner: the producer, the scene, the course and the author.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Only `cues` and `transition` are optional, each with a documented default.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IProps.table

## @evidence contracts/development/common.md#meaningful-documentation

States that the producer's gait table is given as it is.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IProps.body

## @evidence contracts/development/common.md#meaningful-documentation

Names the body's dimensions the table is read at.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IProps.course

## @evidence contracts/development/common.md#meaningful-documentation

States that the course's speed profile times the strides and its curvature chooses the lead, and that a timed course is refused.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IProps.cues

## @evidence contracts/development/common.md#meaningful-documentation

Defines how a cue window commands a stride's gait and lead, the windows' order, the default, and how shared cues let a formation change together.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IProps.transition

## @evidence contracts/development/common.md#meaningful-documentation

States the default when absent.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IBody

## @evidence contracts/development/common.md#meaningful-documentation

Describes the body a table is read at.

## @evidence contracts/development/design.md#principled-representation

The withers height scales the table, the hip height sets a Froude change point, the mass a mass-scaled one, and the tempo the individual stride time. Each is the measure its rule reads.

## @evidence contracts/development/design.md#minimal-and-owned-surface

`mass` is required only by a mass change rule, and `tempo` defaults to the table's mean.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IBody.withers

## @evidence contracts/development/common.md#meaningful-documentation

Gives the unit, the sign and the scaling it drives.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IBody.hip

## @evidence contracts/development/common.md#meaningful-documentation

Gives the unit, the sign and the Froude rule that reads it.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IBody.mass

## @evidence contracts/development/common.md#meaningful-documentation

Gives the unit, the sign and when it is required.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IBody.tempo

## @evidence contracts/development/common.md#meaningful-documentation

Defines the range, its meaning within the table's spread and the default.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ICue

## @evidence contracts/development/common.md#meaningful-documentation

Describes a gait commanded over a window.

## @evidence contracts/development/design.md#principled-representation

A window and a gait are what a rider's aid commands. The lead is optional because the turn gives it otherwise.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four fields; the stride the command takes effect in is the plan's.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ICue.from

## @evidence contracts/development/common.md#meaningful-documentation

Names the window's first film second.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ICue.to

## @evidence contracts/development/common.md#meaningful-documentation

Names the window's last film second and that it follows `from`.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ICue.gait

## @evidence contracts/development/common.md#meaningful-documentation

States that the gait is one the table declares.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ICue.lead

## @evidence contracts/development/common.md#meaningful-documentation

Defines the commanded lead, a counter-canter, the default and that a gait without a lead ignores it.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.Lead

## @evidence contracts/development/common.md#meaningful-documentation

Names the side of a leaded gait's leading limbs.

## @evidence contracts/development/design.md#principled-representation

A closed pair of sides covers both leads.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two literals.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ITransition

## @evidence contracts/development/common.md#meaningful-documentation

Explains how a change of gait passes: each foot's touchdown and duty blend by minimum jerk while each foot keeps its rhythm (Ijspeert 2008), and the old gait's last stride is shifted to keep swings between the two gaits' steady swings (Hildebrand 1965). States that a change of lead alone swaps at once.

## @evidence contracts/development/design.md#principled-representation

The two lengths separate the two kinds of change the studies measured: direct changes between gaits of one symmetry, and dissociating changes between a symmetrical and a leaded gait.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two optional numbers with cited defaults.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ITransition.direct

## @evidence contracts/development/common.md#meaningful-documentation

Defines the change it governs, its sources (Argue and Clayton 1993; Griffin et al. 2004), the sign and the default of 1.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ITransition.dissociating

## @evidence contracts/development/common.md#meaningful-documentation

Defines the change it governs, its source (Nauwelaerts, Aerts and Clayton 2013), the sign and the default of 2.5.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStride

## @evidence contracts/development/common.md#meaningful-documentation

Describes one stride.

## @evidence contracts/development/design.md#principled-representation

A stride carries its window, gait, lead, footfall row, how far a change has passed, and which feet land together: everything a rider times to.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Footfalls reuse `IAutoMovieMotionCycle.IFootfall`.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStride.index

## @evidence contracts/development/common.md#meaningful-documentation

Names its position along the plan.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStride.start

## @evidence contracts/development/common.md#meaningful-documentation

Defines its start as the reference foot's previous touchdown.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStride.end

## @evidence contracts/development/common.md#meaningful-documentation

Defines its end and the infinite end of a stride the entity halts in.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStride.gait

## @evidence contracts/development/common.md#meaningful-documentation

Names its gait.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStride.lead

## @evidence contracts/development/common.md#meaningful-documentation

Defines how the lead is chosen and what a gait without a lead reports.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStride.footfalls

## @evidence contracts/development/common.md#meaningful-documentation

Defines the row's order, its blending and its touchdown shares, including where share 0 lands.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStride.settled

## @evidence contracts/development/common.md#meaningful-documentation

Defines its range and its value for a settled gait.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStride.pairs

## @evidence contracts/development/common.md#meaningful-documentation

Names the pairs of feet that land together.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPair

## @evidence contracts/development/common.md#meaningful-documentation

Describes a diagonal or lateral pair landing together, with examples.

## @evidence contracts/development/design.md#principled-representation

A pair is named after its fore's side, as riders name a diagonal, so a rising trot's sitting diagonal reads directly.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Its type, side and the two effectors.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPair.type

## @evidence contracts/development/common.md#meaningful-documentation

Names the pair's kind and its naming rule.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPair.side

## @evidence contracts/development/common.md#meaningful-documentation

Names its fore's side.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPair.fore

## @evidence contracts/development/common.md#meaningful-documentation

Names the fore.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPair.hind

## @evidence contracts/development/common.md#meaningful-documentation

Names the hind.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStance

## @evidence contracts/development/common.md#meaningful-documentation

Describes one foot's stance from touchdown to lift-off.

## @evidence contracts/development/design.md#principled-representation

A stance's window is what a stride kernel plants a foot by and what a cue names, so it is stated in film seconds with its stride and count.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five fields; the plant's position belongs to the stride kernel.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStance.effector

## @evidence contracts/development/common.md#meaningful-documentation

Names the planting effector.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStance.count

## @evidence contracts/development/common.md#meaningful-documentation

Names its count among this effector's stances and its origin.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStance.stride

## @evidence contracts/development/common.md#meaningful-documentation

Names the stride its touchdown belongs to.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStance.start

## @evidence contracts/development/common.md#meaningful-documentation

Names the touchdown in film seconds.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IStance.end

## @evidence contracts/development/common.md#meaningful-documentation

Names the lift-off and the infinite end of a foot that stays down.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPlan

## @evidence contracts/development/common.md#meaningful-documentation

Describes a planned footfall sequence.

## @evidence contracts/development/design.md#principled-representation

The clock serves phase-locking, the strides and stances serve code, and the instants serve cut tables. All three are derived from one stride schedule.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four fields reusing the cycle and instant contracts.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPlan.cycle

## @evidence contracts/development/common.md#meaningful-documentation

Names the published clock, its unit and its footfalls, and who phase-locks to it.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPlan.strides

## @evidence contracts/development/common.md#meaningful-documentation

States their order.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPlan.stances

## @evidence contracts/development/common.md#meaningful-documentation

States their order and tie rule.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IPlan.instants

## @evidence contracts/development/common.md#meaningful-documentation

Lists every cue name and when it falls.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IMove

## @evidence contracts/development/common.md#meaningful-documentation

Names the reader, `AutoMovieMotionLegged.move`, and states that it adds the entity whose rig is posed to the footfall plan's props.

## @evidence contracts/development/design.md#principled-representation

It extends `IProps`, so the footfalls a movement keeps are planned from exactly the props `plan` reads; the entity, the nodding link and the ground are the only additions.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Only `entity` is required; `neck` and `ground` have documented defaults.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IMove.entity

## @evidence contracts/development/common.md#meaningful-documentation

States what the entity must carry: an effector per table limb of the same id, its chain root to tip on spherical joints under a parent link, and names the quadruped producer's entity as one.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IMove.neck

## @evidence contracts/development/common.md#meaningful-documentation

Names the link the gait's nod pitches, what turns with it, a quadruped's neck as the example, and that the head does not nod when absent.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IMove.ground

## @evidence contracts/development/common.md#meaningful-documentation

States that the feet are planted on it and the body fitted to it, and the level default.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IMoveResult

## @evidence contracts/development/common.md#meaningful-documentation

Describes the result: the moved entity or the first defect.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IMoved

## @evidence contracts/development/common.md#meaningful-documentation

Describes a moved entity.

## @evidence contracts/development/design.md#principled-representation

The success variant, discriminated by `success`, returning both the footfall plan and the entity plan, so a rider's cues and the pose read the same strides.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The discriminant, the footfalls and the entity plan.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IMoved.success

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of success.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IMoved.footfalls

## @evidence contracts/development/common.md#meaningful-documentation

Names the footfall plan the movement keeps, as `plan` gives it.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IMoved.plan

## @evidence contracts/development/common.md#meaningful-documentation

States what the entity plan holds (the pose, the `stride` cycle, the course's and the footfalls' instants) and the window it runs over.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

Describes a planned footfall sequence.

## @evidence contracts/development/design.md#principled-representation

The success variant of the result, discriminated by `success`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The discriminant and the plan.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of success.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.ISuccess.value

## @evidence contracts/development/common.md#meaningful-documentation

Names the plan.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

Describes a refused plan that names the field to change.

## @evidence contracts/development/design.md#principled-representation

The failure variant carries the field, its value, the accepted range, the reason and the fix, as the course kernel's failure does.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five fields beside the discriminant; the range reuses `IRange`.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IFailure.success

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of failure.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IFailure.axis

## @evidence contracts/development/common.md#meaningful-documentation

Lists every field a failure names.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IFailure.value

## @evidence contracts/development/common.md#meaningful-documentation

Names the value found.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IFailure.feasible

## @evidence contracts/development/common.md#meaningful-documentation

Names the accepted range and when it is null.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IFailure.reason

## @evidence contracts/development/common.md#meaningful-documentation

Names why it is refused.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IFailure.fix

## @evidence contracts/development/common.md#meaningful-documentation

Names what to change.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IRange

## @evidence contracts/development/common.md#meaningful-documentation

Describes an accepted range.

## @evidence contracts/development/design.md#principled-representation

Its bounds, nullable where unbounded, and its unit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three fields beside the discriminant.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IRange.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of a range.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IRange.minimum

## @evidence contracts/development/common.md#meaningful-documentation

Names the least accepted value and the unbounded case.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IRange.maximum

## @evidence contracts/development/common.md#meaningful-documentation

Names the greatest accepted value and the unbounded case.

# src/motion/IAutoMovieMotionLegged.ts#IAutoMovieMotionLegged.IRange.unit

## @evidence contracts/development/common.md#meaningful-documentation

Names the unit.
