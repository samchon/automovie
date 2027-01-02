# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.flat

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template names six flexion axes through `bodyOf.part`. Its straight, forward, trailing and raised leg poses are authored angles shared by every rig. A release repeats the preceding landing or the opening stand. The stated side selects the passing and landing poses, with both legs straight at the closing landing. The public `keyed` template receives each root placement and phase duration unchanged. No limb lengths, support decisions, joint solves or time calculations enter this selection.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.keyed

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template passes one sequence to the public `AutoMovieMotionPosture.base` primitive. It associates each authored release, passing pose and landing with its root transform and names the moments by step number. The initial and settled keys use the same authored standing values. Step numbering changes only names. The template computes no displacement, angle or duration and makes no support claim. The compiler owns the clock and the curves.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.walk

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a walk with one authored entry for each step: side, place, turn, seconds, slope and the beat until which the foot stands. The result is one `AutoMovieMotionPassage.course`, whose beats and contacts `walkHelpers.parts` lists.

Each step gives the beats `off`, `mid` and `land` with its index. The swing is the public number `seconds × (1 − shared) × 0.5` in both halves, and the time on both feet is `seconds × shared`. They are terms for the compiler. `parts` binds the double support and the seconds of a step to one name each, so the halves and the overlap of a drawn step add up.

A foot stands until the moment that its author states, `opening` for the first stand and `until` for each landing. `footfallsOf` pairs each stand with its step and keeps which two footfalls are down after it. It searches for no departure. A release that does not fit the next step is passed on unchanged and shows as a contact beside the swing or as missing support.

Places half way are declared halves of two sums, the higher of two places is the public term `greatest`, and a turned place is a `carried` frame. Shape inputs that the author leaves out are 0 or absent, which states no lean, no bob, no toe angle and no swing of the trunk. Fixed values are the spreads of `spreadsOf` and the holds of `foothold`. `ROLLS`, `BACK` and `TRUNK` are data for a caller.

`walkCase.ts`, `walkWay.ts`, `goesAlong.ts` and `borneCases.ts` walk with it, and so do the website recipe and the scaffold's `walks.ts`. `AutoMovieMotionWalk.test.ts` expects a release at an unknown moment to be reported. It also draws the duration, place and slope of a step and the shape of the whole walk, among it the double support, and expects one name for each. Earlier CI exceeded the chest acceleration by 41,856.887 deg/s² near 1.71145 s on the slope with a bag, which is open in Kinematics. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.evenly

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares an even walk of any length with one description of a pass. It hands the result of the public `evenSteps` to the public `AutoMovieMotionPassage.steps` and adds only the id, the start and the cut.

`evenSteps` needs the names of the moments between which the walk goes. This function gives it `<id>/begin` and `<id>/end`, the public moments of the group that it returns, so stands beside the cycle and the arrival of the hips refer to that group. `standingAt` supplies the begin as the standing moment or names the authored one.

Nothing is counted out per step. The repetition is the `count` of the cycle, and a cut stays the `until` of the passage. No number is formed in this function, and what `evenSteps` forms is described in its own answer.

`gaitOf.ts` and `borneCases.ts` use it. Earlier CI exceeded the acceleration limit of a knee by 4,242.246 deg/s² at 1.0434375 s when the duration of a step varied, which is open in Kinematics. `AutoMovieMotionWalk.test.ts` combines a drawn stride with a tabled double support, expects one name for each and, for every row of the table, the declaration of the literal numbers. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.evenSteps

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Returns the inputs of the public `AutoMovieMotionPassage.steps` for an even gait, so that an author can put them into another passage. It states no group and no node of its own. `walkHelpers.cycle` assembles the two ends, the shift per pass, the stands beside the passes and where the hips rest.

The first foot has phase 0 and the other one 0.5. A foot lands at the share `0.5 − 0.5 × shared`, and the passing foot is level with the standing one at half of that. These are public sums over the authored share. The period is twice the step and the shift twice its length, written as factors. The last places come from the authored number of passes as a factor, so no place is accumulated.

Seven inputs get one name each, among them the seconds, the length and the double support. The knee keys therefore take the same shares as the contacts, and both feet read one draw. Knee keys exist only when `limb` gives them.

Three rules of the gait are fixed in the declaration: the hips are asked over the standing foot once in a pass with 5°, they come to rest half a step before the end, and a foot is clear by `lifts` at the edges at which it leaves or lands whole. The source comments give the reasons.

`evenly` and `gaitOf.ts` consume it, the latter also for a crowd. Earlier runs exceeded the limits of knee and hip by 79,388.6 and 47,428.46 deg/s² at 0.441788 s of the first swing and that of the ankle by 33,203.96 at 0.472384 s. Kinematics owns those findings. `AutoMovieMotionWalk.test.ts` draws the loading and the step time apart and reads which of the two each stand beside the passes waits for. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.onMarks

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares steps onto frames that the author names, such as treads, stones or the deck of a boat. Each mark has a side, a frame, a lift, the share of the weight at landing and the beat until which the foot stands there. The result is one `AutoMovieMotionPassage.course`.

A swinging sole is asked over a public `between` frame of the place it left and its mark, with equal weights and the authored lift above it. At the landing the hips are asked over another such frame with the share `leans` and its declared complement. The swing and the overlap are the same terms as in `walk`.

Where a foot stood before its first step is its own `rests`, or its held sole carried by `ground`, or that sole as it stood. The function picks among them by which input exists. `footfallsOf` returns the last mark of each foot by walking once through the authored order. A mark, a rest and the ground are named by `sharedFrame`, so swing, landing, contact and the next step refer to one frame.

The hold on a mark is that of `treads.HOLDS.Sole`, and a first stand on a carrier keeps the offset it had through the public `kept` directions. The spreads are the fixed shares of `spreadsOf`.

`stepsTo.ts` and `pushedCases.ts` step with it. An earlier run brought the hips to −35.280 mm instead of +70 mm at the landing with a share of 0.85, outside the spread of 57.189 mm. Both feet were in place, so that target is open in Kinematics. `AutoMovieMotionWalk.test.ts` draws the double support over three marks and expects one name for it, with both halves of a swing and the overlap adding up to a step. The suites state `opening` and `until` and have not run on this revision, and independent review is outstanding.

- satisfied: true
