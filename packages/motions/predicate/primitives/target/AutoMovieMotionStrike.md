# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.strike

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a blow of an end against a target, such as a fist, a hoof or a tail. The author gives the end, the target, the held directions, the speed along an axis, the windup, the three durations, what may meet under which law, and the stance. The compiler finds the stroke and resolves the impact.

`times` names `turn`, `contact` and `end`, each counted from the one before. A windup by place is a frame goal at `turn`, stated from the target as it is at `contact` through a public `held` frame. A windup by joints is a set of `base` keys with an authored lead before `contact`. The hit is a frame goal at `contact`.

The speed is a public measure: the rate of the distance from the target along the authored direction, with equal bounds. A direction that is mirrored on the target is stated by `align.reflect`. The helper does not predict where a moving target will be and does not solve a speed. The meeting starts at `begin` and stays open, so a blow that is called off can still touch.

`Striking` reaches it through `delivered`. Several findings are open in Kinematics. Earlier runs reported a missed clearance of 1.008 mm and an undecided angular momentum in the Human stance without a step, and the kick of the small walker missed `turnZ` by 1.103° and 1.130°. The Human stance with a step and the horse kick have no result. The Strike suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.swing

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a blow with something held, such as a bat, a hammer or a sword. It states everything that `strike` states, and one more relation for each grip from `begin` until `holds`. The end that hits may lie on the held thing, which moves with the hands because of these relations.

`holds` is a moment of the author, or null for a grip that never opens. If several grips refer to a deferred moment, `sharedMoment` names it so that they open together. The grips stand outside the part that `until` can cut, so a blow that is called off does not drop the thing.

The function shares `times`, `standing` and `blow` with `strike` and adds no speed or path for the thing. `Striking` calls it through `delivered` when its author gives a grip. The release, the two hands and the cancelled swing are cases in `AutoMovieMotionStrike.test.ts` and `AutoMovieMotionStrike.boundaries.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.launch

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a throw: the grips, the windup, the release and what the thing leaves with. Every grip ends at `release`. The author states either the velocity at the release or the place and time of the arrival. With a place, the speed at the release follows from gravity in the compiler.

A stated velocity becomes a public frame goal with `velocity` and its tolerances, while all directions of place and turn are open. A stated arrival becomes a frame goal marked `required` at the instant `arrival`, counted from `release`. The function contains no ballistic formula and no choice between the two.

The windup by place refers to the release frame as it is at `release`, so frame and thing are named once by `sharedFrame`. The windup by joints uses `wound`, and a release frame is optional with it. The stance adds bearings, balance and wishes at `release`.

`Throwing` composes it. The velocity, the spin, the arrival, and a turning point that goes along with the drawn place and attitude of the release are cases in `AutoMovieMotionStrike.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.send

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares what a thing leaves with when nobody throws it, such as a served ball or an arrow. It has the two forms of `launch`. A velocity is stated at `begin`, which is also `end`. A place is stated as a required goal at `end`, which comes after the authored flight.

Both branches use the same local helpers, `leaving` and `reached`, as `launch`. The type of `leaves` selects the declaration, and no value is compared. The function states no grip and no path, so the thing flies by the laws of the staging.

`Sport` and `Shooting` call it, and so does `gameCases.ts`. The velocity on both sides of `begin` and the arrival at a place are cases in `AutoMovieMotionStrike.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.outcomes

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares what follows from what is touched. The author lists the cases with two sets of bodies and the statements that then hold, the latest moment to wait for, and the statements for the case that nothing touches. The compiler observes the simulation and chooses.

`met` is a public event instant after `begin`. Its condition is `any` of the touches and of the moment `latest`. The public `choice` at `met` lists the same conditions in the order of the author and ends with `otherwise`. `IAutoMovieStagingChoice` defines that the first true condition is taken when no seed is stated.

The function evaluates no condition and does not look into the statements of a case. The id of a case is kept, so its moments can be named. `besideVehicleCases.ts` uses it. Two touches at once, the missed touch and a shared statement are cases in the Strike suites. They have not run on this revision, and independent review is outstanding.

- satisfied: true
