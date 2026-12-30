# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.walk

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionWalk.ts` passes `walkHelpers.parts` into `Passage.course`. The helper reads each step once for its swing, hip goals and landing contacts. `stride` names `off` and `land` by declaration order. `footfallsOf` connects each `off` directly to the open contact on its authored side and replaces it with that `land`. No search uses positions or times. The starting contacts use the walk’s treads. A step override starts at its own landing. A rolling tread uses the adjacent departure or landing, and a continuing stand uses the course endpoint supplied by its caller. The compiler evaluates sums for the wait, overlap, half swings and trunk motion, `greatest` for clearance, and the mass frame including `carries`. An omitted `still` begins the transfer at `begin`. An omitted `settles` ends the course at the last landing. When the step list is empty, both initial treads and one balance declaration for the walker and load continue from `begin`. A zero `still` beat supplies the endpoint only if no wait or settling beat exists. No foot releases or lands in this case.

`AutoMovieMotionWalk.test.ts` reads beat order and seconds, sole parts, `slope`, `waits`, `toes`, `passes`, `bobs`, `leans`, `arms`, `trunk` and `carries`, and plays `walk` with a table pace and a carried bag. `AutoMovieMotionWalk.boundaries.test.ts` checks that the initial contacts keep the walk's support choice and each landing applies its own choice (`walkHelpers.parts`). The file also reads `settles` and rolling steps, and `AutoMovieMotionWalk.transfer.test.ts` plays repeated steps. `AutoMovieMotionWalk.manner.test.ts` varies `loads` through `checkVaried` (both seeds, fresh replay, two table rows) and calls `assertActJoins` over both steps.

Four opening-contact checks previously failed locally. The first step's override had also changed both initial stands. After `walkHelpers.ts:327-328` used the walk's bearing until each foot departed, the earlier run passed all 39 selected cases across `AutoMovieMotionWalk.boundaries.test.ts`, `footfallsOf.test.ts`, `AutoMovieMotionStance.test.ts` and `AutoMovieMotionReaction.test.ts`.

Earlier CI ran 85 cases in the seven cited Motions test files. 82 passed and 3 failed. The slope walk with a bag, the cut during `onMarks` and the varied `evenly` step duration failed. The twelve-step case passed. The slope case reached the step limit in earlier CI. In another CI run, the chest acceleration exceeded the 10,800 deg/s² limit by 41,856.887 deg/s² near 1.71145 s.

`AutoMovieMotionWalk.test.ts` follows the root, both soles, the right palm and the bag over three steps on a slope. At each roll it also checks the toe pad velocity at departure and heel velocity at landing with `assertSupportRate`. Missing proof: In an earlier run, the slope selection timed out before this case returned a result. Motions needs a completed run in CI with these rate checks. The earlier published run predates them and failed the separate varied step duration case.

`walkHelpers.stride` names the departure and landing before `footfallsOf` connects each departure to its open contact. `AutoMovieMotionWalk.test.ts` reads the public course for rolling supports, parts, timing, turns, arms, carried mass and spreads. `assertCourseJoins` compares the slope walker and carried bag on both sides of moving beats. The work-recorder controls now live in `stageWork.test.ts`. The cut in `AutoMovieMotionWalk.test.ts` at 0.55 s leaves the first sole in flight and releases only `touch1`. It requires the two planned landings to retain the 0.85 and 1.45 s clock.

`assertCutParity` compares that cut with the complete walk. Only the uncut walk can acquire the first new contact and transfer onto it at the next departure. `AutoMovieMotionWalk.test.ts` gives the heel its own hold and the pads the common hold, then checks each named contact on both feet. These changes remain unverified.

The rolling step checks for both leads previously passed in `AutoMovieMotionWalk.boundaries.test.ts`. The prior selection produced no verdict on the 0.55 s cut. Its current comparison includes the incoming pose and rates of all links and both directions of reading the seams. The slope with a carried bag, moving interruption and varied loading still need the affected playback checks.

The earlier rolling cases do not cover the empty list. Motions needs the original bearing parts, carried mass and final clock with and without a wait or settling beat, including a cut while standing.

On a slope compare the final heel and toe sites in the local tread frame at every roll, using each rest sole length for the 0.5% position and size limits. Compare the carried item against its own rest span and bound full rotations by 0.5°. The accumulated error at the last landing uses the same sole length as at the first. Check support rates and the carried mass independently.

`walkHelpers.parts` names a varying common hold under `@Passage/walkHold`. `treadsOf` gives a tread override its own index, prefixed with the step index for a local override. `sharedDirections` distinguishes directions and bounds. The same authored hold supplies its continuing contacts. The per-part duration draws stay independent. Motions needs the heel and pad freedoms compared under both a common bound and two equal but independently varied overrides.

`walk` uses `standingAt` to name the passage beginning or bind the supplied standing cue. Motions still needs the first support and departing foot compared when the start follows a separate standing instant.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.evenly

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionWalk.ts` binds `evenSteps` to the named `begin` and `end` of the enclosing `Passage.steps`. The held starting frame uses `stood` or `from`. `walkHelpers.cycle` declares each side once with a half-pass phase difference. The compiler repeats the two-foot displacement for `passes`, evaluates the shared period and keeps the starting and stopping contacts beside that cycle. `until` belongs to the passage, so a cut interrupts both recurring and outside contacts without rewriting their planned clock. `standingAt` reuses `@Passage/begin` when the author omits the standing cue. A separate `stood` cue keeps its own identity. Step duration and load each have a separate binding in the nested declarations.

`AutoMovieMotionWalk.test.ts` reads that ten passes state no more than one and when they end, compares `evenly` with `Passage.steps` of `evenSteps` and reads a sibling across the unsupported part. `AutoMovieMotionWalk.boundaries.test.ts` reads stationary heels for both first feet, and `AutoMovieMotionWalk.manner.test.ts` varies `seconds` through `checkVaried` and reads where both feet end.

`AutoMovieMotionWalk.test.ts` plays six steps through `Walk.evenly` and separately through `Walk.evenSteps` consumed by `Passage.steps`. It checks all six landing positions and three `rightPassed` and three `leftPassed` instants by time and pass index. `assertJoined` checks the root and both feet. `assertJoined.replay` compares every event, instant, group, pose, rate and contact on both sides of each event and group boundary across the two public forms. All four six-step cases previously passed.

Earlier CI ran 55 cases in the three cited Motions test files. 52 passed and 3 failed. The slope walk with a bag, the cut during `onMarks` and the varied `evenly` step duration failed. The twelve-step case passed. In the varied case `knee0` exceeded the acceleration limit by 4,242.246 deg/s² at 1.0434375 s.

Missing proof: the public pass comparisons now cover the nominal gait. The varied step duration still has the unresolved knee acceleration miss above. Owner: Kinematics and Motions. Repair: verify the acceleration against each varied duration and repeat the manner and unit checks.

`AutoMovieMotionWalk.test.ts` compares the direct passage with the public `evenSteps` composition for stationary and moving contacts. `AutoMovieMotionWalk.manner.test.ts` now checks the rates at the end and whether the final supports keep both feet fixed after a varied step duration. `assertCutDeclaration` compares the whole `evenly` result with and without a named cancellation. Only the outer `way.until` may change, including when all the heel contacts lie beside the pass. The heel override and the common pad hold must survive in all eight contacts beside the cycle and all four within it. These changes remain unverified.

The earlier selection returned no result for the two public forms at cancellation. `evenly` forwards `begins` and `stops` under its own id to `evenSteps`, then passes the result to `Passage.steps`. Agreement between the two forms could hide a common release error. Each cut play must now lose `beside0` at 0.35 s and `beside1` at 0.55 s. The earlier nominal replay cannot establish the knee acceleration at the varied period or the release in the first swing.

The prior body-scoped draw does not establish a consistent period for an occurrence draw. Motions needs both feet compared with independent final positions and rates, including a change to the load time alone.

Use the same original sole length across all passes for the 0.5% position and size limits, including after the final displacement. Compare both full sole rotations within 0.5° in the course frame. The pass clock, knee acceleration and release of each outside contact require their own checks.

`walkHelpers.cycle` uses one set of `treadsOf` declarations before the cycle, in its members and at rest afterward. Each tread takes its own hold ahead of the common `@Passage/walkHold`. Motions needs those three phases compared under variable bounds, including a toe override independent of a heel with the same settings.

`evenly` passes `@Passage/begin` as the default origin to `evenSteps`. Motions still needs the first and second pairs of contacts measured for a shifted start and independent cue.

`evenly` delivers the staged gait from `evenSteps` to `Passage.steps`. The same stride shifts the feet, the repeated pass and the final root. The shared support fraction determines touchdown, the knee phase and the first release. Motions still needs a drawn stride and a separately tabled support fraction measured through both feet and the stop.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.evenSteps

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionWalk.ts` returns the `Passage.steps` arguments assembled by `walkHelpers.cycle`. The caller supplies `begins` and `stops`. `@Passage/stepSeconds` supplies both period bounds, contact offsets and the hip arrival. `@Passage/loads` supplies the pass start and initial releases. The two names retain separate draws even with identical input laws. `first` selects phase zero. The other foot takes phase one half and a hip goal at the passing share. The ending hip target uses the declared distance less half a step and a five-degree angular spread. `first` and `last` tread roles split the roll and `still` remains outside the cycle. A tread’s own hold precedes the common hold. Optional knee keys use the same passing and landing shares as the contacts. `Passage.steps` consumes these references directly and through `evenly` and `Social.crowdNavigate`.

`AutoMovieMotionWalk.test.ts` reads sole parts, shares, `limb`, the way back and hip rest, and plays a two-legged walker on the returned steps: stands before the first and after the last step, the place of foot n and the hips over the standing foot. `AutoMovieMotionWalk.manner.test.ts` varies `loads` through `checkVaried` and reads where both feet end.

`AutoMovieMotionWalk.test.ts` plays six steps through `Walk.evenly` and separately through `Walk.evenSteps` consumed by `Passage.steps`. It checks all six landing positions and three `rightPassed` and three `leftPassed` instants by time and pass index. `assertJoined` checks the root and both feet. `assertJoined.replay` compares every event, instant, group, pose, rate and contact on both sides of each event and group boundary across the two public forms. All four six-step cases previously passed.

Earlier CI ran 45 cases in the two cited Motions test files. 42 passed and 3 failed. The slope walk with a bag, the cut during `onMarks` and the varied `evenly` step duration failed. The twelve-step case and the varied `evenSteps` load passed.

`AutoMovieMotionWalk.test.ts` compares `evenly` and `evenSteps` in a passage on both sides of a cut at 0.55 s during the first right-foot swing. It requires motion into the cut, a raised advancing right foot, the left foot still planted, identical event and contact order and the same pose and rates. Missing proof: the first swing exceeded knee and hip acceleration limits by 79,388.6 and 47,428.46 degrees per second squared at 0.441788 s and the ankle limit by 33,203.96 at 0.472384 s. Kinematics and Motions must resolve these findings before comparing the cut and the loading variation.

`AutoMovieMotionWalk.test.ts` passes the public result to `Passage.steps`. The cycle must contain no knee bases without a limb and one per side with a limb. The checks compare all keys, body, ramp and contact phases. The load-path timing control now lives in `walkHelpers.test.ts`. `assertCutDeclaration` also checks the returned arguments in `Passage.steps`. The resulting passage must retain its clock, cycle and contacts under the same cut as the direct walk. The crowd cut in `AutoMovieMotionSocial.test.ts` checks this composition as a nested walk. The same heel and pad holds are read from the returned ends and beside contacts and again from the relations of the composed `steps` act. These changes remain unverified.

`gaitOf.ts` returns the public steps with the enclosing action’s begin and stop names. `crowdNavigate` uses them beside the parting gesture. The earlier selection timed out before the direct and nested cut checks. The interrupted passage must retain `rightPassed` for pass zero at 1.35 s without restarting a contact. The swing acceleration, planted left foot, load variation and crowd contacts still require the consuming plays.

Motions needs the period bounds, initial support releases and final hip arrival under two independent, equal-looking load and period draws. Check their effect through both the direct passage and the crowd action.

In `Passage.steps` and `Social.crowdNavigate`, compare each final foot with its independent reference in starting coordinates. Limit displacement and size error to 0.5% of that foot’s original sole length and the shortest rotation including twist to 0.5°. Apply the authored hip spread, joint limits and event requirements separately in both consumers.

The returned `beside` and `ends` contacts share each varying hold by its passage group and tread index. `Social.crowdNavigate` passes these inputs to its nested `walks` group without taking a second sample. Compare the resulting held axes and active contact sets at start, in a pass and after stopping in both consumers. The interrupted and varied plays remain outstanding.

In `walkHelpers.cycle`, `@Passage/stepLength` scales each shift through `sized.place`. `@Passage/doubleSupport` feeds `lands`, `passing` and the adjacent contacts. The knee keys share stance, swing and ramp by name. The clearance and hip height remain separate choices. Motions still needs these choices compared in a carrying action and in a direct `Passage.steps` call with different body measures.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.onMarks

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionWalk.ts` binds each target and initial rest once. `footfallsOf` wires the stated side’s departure to its open contact. A starting foot uses its own rest, the held sole carried by `ground`, or the held sole alone. Later references use the last authored mark on that side. `Passage.course` loads over the opposite sole at the first departure. A mark’s wait replaces the initial load or later overlap. Both swing beats carry the same half-swing expression. At `mid` the compiler blends the starting and target frames with two fixed half weights. At `land` it blends the opposite support and target with the declared complement of `leans` and `leans`, including a centered landing. The target also anchors the new sole contact. The final landing starts balance and the cut applies to the entire way. `standingAt` supplies the held starting pose to the carrier and sole references. Varying the starting offset does not create a new draw for each initial foot.

`AutoMovieMotionWalk.test.ts` reads `ground`, `waits`, `lift`, `until`, contacts and beats, draws a step to show an absent support holds no foot, and plays from stated `rests` and across a cancelled swing. `AutoMovieMotionWalk.boundaries.test.ts` reads the stated stand and a turning carrier. The mark declarations check complementary landing weights for `leans` 0.25 and 0.75 and equal weights at the intermediate positions. `AutoMovieMotionWalk.transfer.test.ts` plays rest transfers, and `AutoMovieMotionWalk.manner.test.ts` varies `loads` through `checkVaried` and calls `assertActJoins` over both marks.

The mark weights previously passed in the 39-case local selection. The separate selection passed seven cases including transfer, release and free-fall controls.

Earlier CI ran 63 cases in the four cited Motions test files. 60 passed and 3 failed. The slope walk with a bag, the cut during `onMarks` and the varied `evenly` step duration failed. The twelve-step case passed. The cancelled right step changed the sampled walker at 0.4 s.

`AutoMovieMotionWalk.transfer.test.ts` covers a platform moving at 0.04 m/s and two landing targets for the hips, at shares 0.15 and 0.85. The contacts must keep pace with the deck on both sides of the swing. `assertActJoins` checks event order and reported rates against the path. In an earlier run, neither hip target was reached in zero gravity. Without a load or pull there is no lateral traction. A separate check now requires the reported 70 mm miss on both sides and the same velocity as the deck at departure and touchdown. Under weight on fixed ground both original targets are required within the stated spread. Of the four controls, both deck cases and the loaded share of 0.15 passed. In a later run, the same three passed again with an explicit `missed` warning required for the named lateral goal on the deck and both loaded goal directions required to be `met`. Missing proof: for 0.85 the loaded walker reached −35.280 mm instead of +70 mm at `cross/land1`, outside the 57.189 mm spread. The mirrored control previously passed both 0.15 cases. Both 0.85 cases reported `nearest` on x at 0.85 s with a 105.280 mm gap against the two contacts, while z and all angles were `met`. The two feet were within 2 nm of their landing positions. For the left step the hips reached x = +43.637 mm by 1.25 s, inside the landing spread but too late. The right step gave the mirror result.

The same left step already had its mass at x = −43.958 mm at `off1`, 56.042 mm from the requested −100 mm. The new loaded checks require both axes of `named0At0` at departure and `rootAt2` at touchdown to be met. In an earlier run, both declaration cases in `AutoMovieMotionWalk.boundaries.test.ts` passed. Changing the share between 0.15 and 0.85 changed only the two landing weights. The departure target, the support spans and the landing clock stayed fixed for each lead. Motions and Kinematics must verify both loaded targets and the full Walk suite.

`AutoMovieMotionWalk.test.ts` checks independent draws for loading, swinging and waiting. `AutoMovieMotionWalk.transfer.test.ts` now owns the moving deck and loaded transfers. Each loaded side and share checks both active contact sets at release and landing, the standing and landed positions, and the mass at 0.4 s and hips at 0.85 s against the original spreads. The root and mass reports must independently mark both horizontal axes met. The interrupted swing in `AutoMovieMotionWalk.test.ts` compares the exact contact sets at 0.4 s and the entire event stream after redirecting the cancelled right step. Both marked landings now have join checks, including the last one when playback continues.

The uncut two-mark walk must actually reach the second mark 0.8 m ahead. `assertCutParity` compares the two cancelled versions with that walk and compares each loaded transfer with its own cut at 0.55 s. Both leads and both shares retain the completed mass transfer and the planned landing time. The standing contact must end at cancellation and the later landing must not engage. The landing test varies the first lean from one quarter to three quarters. It checks both hip targets from the opposite support, both centred swings and unchanged contacts. These changes remain unverified.

One earlier selection passed the moving stand and landing-share declarations on both leads. Another selection timed out before the loaded playback. Source inspection found that the target could be read anew for a contact and for the following step. A getter returning a frame with a fresh draw would then give the swing and support different declarations. `onMarks` now binds each mark and starting rest once. The marked transfer test requires one read and the same target object at `mid1`, `land1`, `way/touch2` and `land2`. The loaded cut also compares both foot speeds to the uncut step at 0.55 s. These changes and both 0.85 landings remain unverified.

A single read of the input object does not prevent each statement drawing again. `internal/statement/sharedFrame.ts` gives each varying mark its own `@Passage/mark` name with the mark index. The swing, hip goal, contact and following step share that declaration. The two initial rests have distinct names and the carrier uses one `@Passage/ground` name for its held and live readings. Explicit sharing names pass through. The compiler still evaluates motion at each use. Motions and Kinematics need the independent equal-looking marks, moving support, interrupted swing and reported loaded transfer errors checked on this revision.

Measure the planted foot relative to its moving mark and the raised foot relative to the two authored endpoints. The 0.5% position and size limits use the rest sole length. Bound the shortest rotation including twist by 0.5°. Compare mass transfer, hip target spread, deck velocity and the absence of contact after cancellation independently.

`supportOf` selects a foot’s rest before the common ground for both the starting contact and the foot reference in `before`. The contact keeps the measured offset with `keptFrom`. A carried frame takes the originally held sole from the support’s held frame to its live frame. The swing midpoint and the opposite hip target therefore retain the same offset on a translating or turning support. Once the foot lands, its new mark replaces the starting reference. Motions still needs an off-centre rest on each side and the loaded mass and hip comparisons above.

`onMarks` binds a staged `leans` share to the mark’s `@Passage/landingShare` name with the mark index. `mixed` weights the target and the previous support with this share and its declared complement. Motions still needs two marks with different shares played on a moving carrier, with the landing and lift times checked separately.

`standingAt` now connects the original soles to the named passage beginning by default. Motions still needs their initial positions compared against independently moved support at a late start.

- satisfied: false
