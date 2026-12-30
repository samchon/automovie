# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.bow

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lean angle now passes through `Frame.turned` and the authored angular bound goes to `measured`. Both must remain staging operands. A tabled lean and a varied limit still need comparison against the chest axis on each side of the low hold.

A plain interval lost the lean when `left` coincided with `low`. `goalInterval` now asks the compiler to retain a moment at that tie. `internal/locomotion/standingAt.ts` selects the shared `stood` cue or the course start for the mass and foot origins. Check the constrained lean to 0.5° and final local displacement to 0.5% of the standing hip-to-sole distance. `AutoMovieMotionBow.bodies.test.ts` still needs the coincident and moving joins on this revision.

`standsOn` supplies both heel and toe references. The `leans` measure compares the root’s held, rotated up axis with the direction to the live chest from `low` to `left`. It constrains a direction and leaves twist free. The separate mass goal holds horizontal coordinates while hip depth is free. Motions still needs the angle, horizontal mass displacement, planted sites and rates through recovery on each body.

Composes one `Passage.course` of `still`, `low`, `left` and `risen` over both feet's standing contacts, with a trunk-lean goal laid between the beats and the centre of mass kept over its stand, so the compiler solves the counterbalance. The durations, degrees and tolerance are inputs, and `stood` is a wiring reference that defaults to the start.

`AutoMovieMotionBow.test.ts` reads feet, trunk lean, weight and that all four supports and the trunk are measured from a declared `stood`. `AutoMovieMotionBow.bodies.test.ts` plays the whole bow with beat seconds, lean and soles, and calls `assertJoined` at `still`, `low`, `left` and `risen`. `AutoMovieMotionBow.manner.test.ts` varies the four durations through `checkVaried` (both seeds, fresh replay, two table rows) and checks the lean and planted soles. Earlier local runs passed both body cases and the manner case.

Earlier CI passed all 6 cases in the three cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionBow.bodies.test.ts` checks both the ordinary bow and a second bow from an explicit stand. It compares the ordered interior beats and one-sided rates. Both cases previously passed with the original 4° check at the low point. The new comparison measures the full angle from hips to chest against the 3° bound. Reconstructing the angle from the positions gave up to 3.000000012°. With 0.000001° for roundoff at that bound and 0.5° on return, both cases previously passed. Motions still needs a passing full suite.

The varied test used a side projection and allowed 4° on a 3° lean and 6° on return. Both suites now use `internal/test/staging/bowLeanError.ts` to include sideways drift. `AutoMovieMotionBow.manner.test.ts` applies the stated 3° bound with the previously measured microdegree allowance, 0.5° on return and 1 mm for planted soles. The trunk, chest and soles have four named joins to verify under each variation.

In `AutoMovieMotionBow.manner.test.ts`, the cut from `still` to `low` checks the moving chest against an uninterrupted descent. The other bow must still reach its lean and come back over the planted soles.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.curtsy

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two foot movements use the same step timing declaration. If its seconds vary, the approach and the return need the same duration input. The repeated low pose likewise needs a single sink. `Passage.course` must keep the return dependent on `risen` and preserve a distance law or an explicit instant. These joins remain unverified.

`standingAt` binds the initial stance or reuses the course start, so the returning heel uses the departing heel’s reference even with a drawn offset. Each step still owns its duration request. In `AutoMovieMotionBow.manner.test.ts`, check rear foot displacement to 0.5% of leg length, held rotation to 0.5° and the exact interval of front support. Current replay is unverified.

`otherOf` identifies the front foot from `behind`. `limbsOf` supplies leg length references and `sum` carries the lateral sign, backward travel and sink. The rear heel is free between `still` and `home`. The tucked toe bears from `placed` to `risen`, then both rear contacts return at `home`. The unverified comparison changes only the rear side and checks the entire front support, both travel intervals, toe position and recovery rates.

Composes one `Passage.course` of `still`, `placed`, `low`, `left`, `risen`, `home` and `settled`, where the front foot stays and the foot behind leaves, lands on its toes and comes back by contacts named to those beats. Durations and offsets are inputs, and the `steps` time is used for both the going and the returning step.

`AutoMovieMotionBow.test.ts` reads which parts bear in each beat and that the foot comes home. `AutoMovieMotionBow.bodies.test.ts` plays both feet behind in turn and checks seven joins (`AutoMovieMotionBow.bodies.test.ts:58-84`). `AutoMovieMotionBow.manner.test.ts:61-78` varies lowering, stay and rise with the right foot behind and checks both supports. The single-side case failed in earlier CI and passed in a later local run.

Earlier CI passed all 6 cases in the three cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionBow.bodies.test.ts` measures the returning toe within 1 mm, checks the front sole and compares one-sided rates through the crossing and return. `AutoMovieMotionBow.manner.test.ts` now varies both choices of the foot behind. Earlier CI failed the curtsy. Motions and Kinematics need to resolve the support failure and verify both directions in the full suite.

The Bow failures reported in earlier CI do not establish successful transfer onto either front foot. Both directions must keep their pose, support and return checks.

`greetingCases.ts` gives the light and formal forms different depths and checks the rear heel halfway from `still` to `placed`. That measurement must accompany the front-foot support checks for both sides.

In `AutoMovieMotionBow.manner.test.ts`, with either foot behind, the cut falls after `placed` and before `low`. The uninterrupted curtsy beside it must keep the front sole down and bring the rear foot home.

- satisfied: false
