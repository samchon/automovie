# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.Leg

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the three leg shapes of a course.

## @evidence contracts/development/design.md#principled-representation

A union tagged by the literal `kind` the archetype course already used keeps every leg one closed shape; the namespace JSDoc records why the tag stays `kind`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Straights and turns are what the archetype rides read today; the clothoid is the shape G12 needs and nothing else is added.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ILegBase

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names what every leg may carry beside its shape.

## @evidence contracts/development/design.md#principled-representation

Grade, reverse and pause are independent of shape, so they live on the shared base; a pause is admitted only at a stop that another leg follows, by the planner.

## @evidence contracts/development/design.md#minimal-and-owned-surface

They are the archetype course's existing leg options, moved unchanged.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ILegBase.pause

## @evidence contracts/development/common.md#meaningful-documentation

Seconds standing at a stop before driving on, positive.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ILegBase.reverse

## @evidence contracts/development/common.md#meaningful-documentation

Whether the leg is driven backward with its facing kept.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ILegBase.rise

## @evidence contracts/development/common.md#meaningful-documentation

Metres gained over the leg at a constant grade.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStraight

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a straight leg and its unit.

## @evidence contracts/development/design.md#principled-representation

A positive horizontal length fixes it; the planner refuses one that is not positive.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the archetype course's straight, moved unchanged.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStraight.kind

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects a straight.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStraight.length

## @evidence contracts/development/common.md#meaningful-documentation

The positive horizontal length, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ITurn

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a circular turn, its radius and its signed heading change.

## @evidence contracts/development/design.md#principled-representation

A positive radius and a nonzero signed angle fix the arc in closed form; the planner refuses a nonpositive radius and a zero angle.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the archetype course's turn, moved unchanged.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ITurn.angle

## @evidence contracts/development/common.md#meaningful-documentation

The nonzero heading change in degrees, positive left.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ITurn.kind

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects a turn.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ITurn.radius

## @evidence contracts/development/common.md#meaningful-documentation

The positive radius seen from above, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IClothoid

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc says the curvature runs linearly from the previous leg's end to its own, names the road and rail practice and the units and sign.

## @evidence contracts/development/design.md#principled-representation

Stating only the end curvature makes continuity at the leg's start hold by construction: there is no start curvature to disagree with the leg before.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the transition curve G12 asks for (#4329); an author eases a join explicitly with it, and `transition` inserts the same shape.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IClothoid.curvature

## @evidence contracts/development/common.md#meaningful-documentation

The signed end curvature, one over metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IClothoid.easement

## @evidence contracts/development/common.md#meaningful-documentation

How the curvature runs along the leg, linear when absent.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.Easement

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives each shape's curvature as a function of the easement's share, where its rate steps or stays continuous, and the sources.

## @evidence contracts/development/design.md#principled-representation

A closed union of two literals names the two cited transition curves; both run between the same end curvatures over the same length, so nothing else varies with the choice.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The clothoid is the existing default; Bloss is the one shape whose curvature rate is continuous, which a two-wheeler's countersteer needs (G12 follow-up, ruled by the supervisor and A4).

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IClothoid.kind

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects a clothoid.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IClothoid.length

## @evidence contracts/development/common.md#meaningful-documentation

The positive horizontal length, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the course of legs and every field's unit, default and refusal.

## @evidence contracts/development/design.md#principled-representation

Speeds, rates, marks and pauses are admitted together by `AutoMovieEngineMotionCourse.plan`, which returns the first defect in the field an author changes.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Every field is the archetype course's except `transition`, which eases curvature steps without making the author split legs, `easement`, which chooses the curve those easements follow, and `jerk`, which caps the speed profile's jerk so pedals, suspension and lean read a continuous acceleration.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.acceleration

## @evidence contracts/development/common.md#meaningful-documentation

The positive acceleration, required only where the course speeds up.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.at

## @evidence contracts/development/common.md#meaningful-documentation

The film second the course begins, 0 when absent.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.cruise

## @evidence contracts/development/common.md#meaningful-documentation

The positive cruising speed, metres per second.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.deceleration

## @evidence contracts/development/common.md#meaningful-documentation

The positive braking, required only where the course slows.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.easement

## @evidence contracts/development/common.md#meaningful-documentation

The curve the inserted transitions follow, clothoid when absent so older courses plan the same.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.endSpeed

## @evidence contracts/development/common.md#meaningful-documentation

The end speed of a course without marks, 0 when absent.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.jerk

## @evidence contracts/development/common.md#meaningful-documentation

The positive jerk cap, the window it sets, its effect on arrival, the source of the filter and the three conditions the planner refuses.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.kind

## @evidence contracts/development/common.md#meaningful-documentation

The optional literal telling a course from a plan.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.legs

## @evidence contracts/development/common.md#meaningful-documentation

The legs in order, at least one.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.speeds

## @evidence contracts/development/common.md#meaningful-documentation

One speed mark per leg end, the last the end speed.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.start

## @evidence contracts/development/common.md#meaningful-documentation

The root's start and heading.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.startSpeed

## @evidence contracts/development/common.md#meaningful-documentation

The speed at the start, 0 when absent.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourse.transition

## @evidence contracts/development/common.md#meaningful-documentation

The clothoid length inserted at each curvature step, half from each leg, or none when absent.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourseStart

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the root's start on the floor and its heading.

## @evidence contracts/development/design.md#principled-representation

Floor X and Z with a heading fix the path's origin; height starts at 0 and follows the grades.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It replaces the archetype course's anonymous start literal with a named object type.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourseStart.heading

## @evidence contracts/development/common.md#meaningful-documentation

The heading in degrees about +Y.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourseStart.x

## @evidence contracts/development/common.md#meaningful-documentation

X in metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ICourseStart.z

## @evidence contracts/development/common.md#meaningful-documentation

Z in metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ISample

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names one timed sample and its units.

## @evidence contracts/development/design.md#principled-representation

A second and a point; ordering is admitted by `timed`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the archetype timed sample, moved unchanged.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ISample.seconds

## @evidence contracts/development/common.md#meaningful-documentation

The film second.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ISample.x

## @evidence contracts/development/common.md#meaningful-documentation

X in metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ISample.y

## @evidence contracts/development/common.md#meaningful-documentation

Height in metres, 0 when absent.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ISample.z

## @evidence contracts/development/common.md#meaningful-documentation

Z in metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ITimed

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a course timed by samples and its interpolation.

## @evidence contracts/development/design.md#principled-representation

At least two strictly increasing samples, admitted by `timed`; the literal tells it from a course of legs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the archetype timed course, moved unchanged.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ITimed.kind

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects a timed course.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ITimed.samples

## @evidence contracts/development/common.md#meaningful-documentation

At least two samples at strictly increasing seconds.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the state at a second and each field's unit, sign convention and value outside the course.

## @evidence contracts/development/design.md#principled-representation

Every field is a function of the second alone; `acceleration`, `jerk`, `curvatureRate` and `curvatureSecond` are analytic on legs and from the cubic's derivatives on a timed course, so a reader such as a lean's roll acceleration differentiates the curvature in time in closed form.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Steering, lean, wheel spin, suspension and pedals read these fields; acceleration, grade and curvature rate were added for the vehicle laws (N4) and the steering-rate admission.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.acceleration

## @evidence contracts/development/common.md#meaningful-documentation

The rate of speed along the path, 0 outside the course.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.curvature

## @evidence contracts/development/common.md#meaningful-documentation

Signed curvature seen from above, left of travel positive.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.curvatureRate

## @evidence contracts/development/common.md#meaningful-documentation

The curvature's rate per metre of distance, continuous on a Bloss easement.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.curvatureSecond

## @evidence contracts/development/common.md#meaningful-documentation

The curvature rate's own rate per metre of distance, linear on a Bloss easement, with the time derivative it gives.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.distance

## @evidence contracts/development/common.md#meaningful-documentation

Distance travelled along the path, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.grade

## @evidence contracts/development/common.md#meaningful-documentation

Rise over run, positive climbing along travel.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.jerk

## @evidence contracts/development/common.md#meaningful-documentation

The rate of acceleration, `Δa / τ` on a jerk cap's ramps, 0 elsewhere on legs and outside the course.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.placement

## @evidence contracts/development/common.md#meaningful-documentation

The root's placement facing the entity's way, pitched with the grade.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.progress

## @evidence contracts/development/common.md#meaningful-documentation

Forward less reverse distance, what a wheel rolls.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.reverse

## @evidence contracts/development/common.md#meaningful-documentation

Whether the entity travels backward.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IState.speed

## @evidence contracts/development/common.md#meaningful-documentation

Speed along the path, metres per second.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IBend

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a bend and the course fields a refusal names.

## @evidence contracts/development/design.md#principled-representation

The least radius with the fastest speed is what lean and lock admissions judge; field names are set by the planner.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the archetype bend, moved unchanged, with the clothoid and transition fields added to `radiusField`.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IBend.radius

## @evidence contracts/development/common.md#meaningful-documentation

The least radius seen from above, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IBend.radiusField

## @evidence contracts/development/common.md#meaningful-documentation

The field a radius refusal names, per leg kind or sample.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IBend.seconds

## @evidence contracts/development/common.md#meaningful-documentation

The film second the bend begins, or its worst second on a timed course.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IBend.speed

## @evidence contracts/development/common.md#meaningful-documentation

The fastest the bend is taken, metres per second.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IBend.speedField

## @evidence contracts/development/common.md#meaningful-documentation

The field a speed refusal names.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ILegSpan

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a leg's stretch and fastest speed.

## @evidence contracts/development/design.md#principled-representation

From, span and fastest are computed from the laid rows and the speed profile's phases.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the archetype leg span, moved unchanged.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ILegSpan.fastest

## @evidence contracts/development/common.md#meaningful-documentation

The greatest speed on the leg, metres per second.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ILegSpan.from

## @evidence contracts/development/common.md#meaningful-documentation

Where the leg begins along the path, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ILegSpan.span

## @evidence contracts/development/common.md#meaningful-documentation

The leg's length along the path, grade included.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStep

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a curvature jump and where each source of one arises.

## @evidence contracts/development/design.md#principled-representation

Before and after curvatures, place, second and speed state the jump completely; the planner lists every one.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A steering-rate admission refuses on them, and a law that tolerates steps reads where they are.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStep.after

## @evidence contracts/development/common.md#meaningful-documentation

The curvature after the jump.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStep.before

## @evidence contracts/development/common.md#meaningful-documentation

The curvature before the jump.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStep.distance

## @evidence contracts/development/common.md#meaningful-documentation

Where the jump lies along the path, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStep.field

## @evidence contracts/development/common.md#meaningful-documentation

The leg or sample to change.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStep.seconds

## @evidence contracts/development/common.md#meaningful-documentation

The second the entity passes it.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IStep.speed

## @evidence contracts/development/common.md#meaningful-documentation

The speed there, metres per second.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IEasement

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names an easement, clothoid or Bloss, and the fastest its curvature turns.

## @evidence contracts/development/design.md#principled-representation

Its curvature rate is the greatest along it, constant on a clothoid and at the middle of a Bloss easement, so rate times fastest speed bounds the curvature's rate in time over the stretch.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A steering-rate admission reads exactly these numbers to refuse or to name the length that fits.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IEasement.curvatureRate

## @evidence contracts/development/common.md#meaningful-documentation

The greatest signed curvature rate along the path, one over metres squared.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IEasement.fastest

## @evidence contracts/development/common.md#meaningful-documentation

The greatest speed on it, metres per second.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IEasement.field

## @evidence contracts/development/common.md#meaningful-documentation

The leg or `course.transition` that sets it.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IEasement.from

## @evidence contracts/development/common.md#meaningful-documentation

Where it begins along the path, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IEasement.span

## @evidence contracts/development/common.md#meaningful-documentation

Its length along the path, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlanInstant

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a labelled instant.

## @evidence contracts/development/design.md#principled-representation

A second and a label from the list `IPlan.instants` documents.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the archetype plan instant, moved unchanged.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlanInstant.label

## @evidence contracts/development/common.md#meaningful-documentation

The instant's name.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlanInstant.seconds

## @evidence contracts/development/common.md#meaningful-documentation

The instant's second.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a planned course and every field's meaning.

## @evidence contracts/development/design.md#principled-representation

The planner establishes every field once; `when` and `at` are pure functions of their arguments.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Steps, easements, knots and profile were added for the steering admission, the vehicle laws' quadrature and distance-driven cycles; the rest is the archetype plan.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.at

## @evidence contracts/development/common.md#meaningful-documentation

The state at a second, the start before and the end after.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.bends

## @evidence contracts/development/common.md#meaningful-documentation

Where the path bends, for limits.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.course

## @evidence contracts/development/common.md#meaningful-documentation

The course planned, of legs or timed.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.duration

## @evidence contracts/development/common.md#meaningful-documentation

The film second the course ends.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.easements

## @evidence contracts/development/common.md#meaningful-documentation

The easements in path order.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.instants

## @evidence contracts/development/common.md#meaningful-documentation

The named instants in time order.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.kind

## @evidence contracts/development/common.md#meaningful-documentation

The literal telling a plan from a course.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.knots

## @evidence contracts/development/common.md#meaningful-documentation

Strictly increasing seconds between which the state is smooth, from start to end, shifted copies included under a jerk cap.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.legSpans

## @evidence contracts/development/common.md#meaningful-documentation

Each leg's stretch, none for a timed course.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.length

## @evidence contracts/development/common.md#meaningful-documentation

The path's length, metres.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.peak

## @evidence contracts/development/common.md#meaningful-documentation

The greatest speed, metres per second.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.profile

## @evidence contracts/development/common.md#meaningful-documentation

The speed profile of a course of legs, null for a timed or jerk-capped course.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.steps

## @evidence contracts/development/common.md#meaningful-documentation

The curvature jumps in path order.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IPlan.when

## @evidence contracts/development/common.md#meaningful-documentation

The first second a distance is reached, clamped to the course.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IResult

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the planning result.

## @evidence contracts/development/design.md#principled-representation

A success union discriminated by `success`, as convention requires, so an author defect is data rather than a throw.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Engine kernels cannot throw a package's refusal type; each consumer maps the failure into its own refusal (the archetype course does).

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a planned course.

## @evidence contracts/development/design.md#principled-representation

It carries the plan only when planning succeeded.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Readers need nothing else from a success.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ISuccess.plan

## @evidence contracts/development/common.md#meaningful-documentation

The plan.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

The true literal marks a success.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a refused course and each field.

## @evidence contracts/development/design.md#principled-representation

Axis, value, feasible range, reason and fix are the fields of every AutoMovie refusal, so a consumer maps it without loss.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The archetype course turns it into `AutoMovieArchetypeRefusal` with the same strings.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IFailure.axis

## @evidence contracts/development/common.md#meaningful-documentation

The field at fault.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IFailure.feasible

## @evidence contracts/development/common.md#meaningful-documentation

The values the field may take, or null.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IFailure.fix

## @evidence contracts/development/common.md#meaningful-documentation

What the author can change.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IFailure.reason

## @evidence contracts/development/common.md#meaningful-documentation

Why the value is refused.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IFailure.success

## @evidence contracts/development/common.md#meaningful-documentation

The false literal marks a failure.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IFailure.value

## @evidence contracts/development/common.md#meaningful-documentation

The value found in the field.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IRange

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a feasible range.

## @evidence contracts/development/design.md#principled-representation

Null bounds express open sides; the literal `type` tags it as convention requires for a new union member.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Courses state only ranges as feasible values, so no alternatives variant is added.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IRange.maximum

## @evidence contracts/development/common.md#meaningful-documentation

The greatest value, or null.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IRange.minimum

## @evidence contracts/development/common.md#meaningful-documentation

The least value, or null.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IRange.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal tags a range.

# src/motion/IAutoMovieMotionCourse.ts#IAutoMovieMotionCourse.IRange.unit

## @evidence contracts/development/common.md#meaningful-documentation

The unit of the bounds.
