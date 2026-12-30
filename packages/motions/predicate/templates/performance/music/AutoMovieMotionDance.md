# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.steps

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`standingAt` calls `sharedMoment` to retain a single explicit standing cue. Otherwise the course’s `begin` supplies any varied start, avoiding another draw of the start offset for every foothold. `AutoMovieMotionDance.bodies.test.ts` still needs the rotating landing and mid-step cut with local displacement within 0.5% of leg length and constrained orientation within 0.5°. Release names must match independently.

`floorOf` uses `limbsOf.ways` for the declared scene or leg units. The raised sole targets the midpoint between the held departure and the new footprint in the standing axes. `foothold` carries each contact about the foot pivot. An open ball support gains a heel at `stood` only on a timed close. The closing mass goal uses both soles. Motions still needs the moving join with a rotated landing, the earlier toe release and the uninterrupted opposite support on both body scales.

Composes a `Passage.course` of each named leaving, passing and footfall with passing support, every part's contacts and the closing stand. `opening` supplies both initial release moments and each step supplies `until` for its own landing. A null release leaves that support in place. The template passes the names to `Passage.course` without searching other steps. Each landing requests its own `at` from `begin`. Departure references that landing with a negative `air` offset, and the passing pose references the midpoint of the two instants. The former delay from the preceding footfall could shift later steps when the preceding landing moved. These timing changes remain unverified. Each step supplies `air`, the opposite foot's bearing part and either a hip pose or a facing. `ball` chooses toe pads instead of a sole. A timed close requires `endFacing`.

`AutoMovieMotionDance.test.ts` reads step times, that a foot bears from its footfall to its next step, a ball step on its toes until the close and the weight going to the bearing part. `AutoMovieMotionDance.bodies.test.ts` plays `steps` over scene places, and `AutoMovieMotionDance.manner.test.ts` varies `closes` after two steps through `checkVaried` (both seeds, fresh replay, two table rows).

Earlier CI ran 29 cases in the three cited Motions test files. 26 passed and 3 failed. The lowered sway, steps to scene beats and varied close after two steps failed. The scene steps had support and acceleration errors. The varied close missed support.

The body case "steps to beats of the scene lift the foot, set its ball at its place and lower the hips" failed in earlier CI and again in a local run: five leg acceleration misses between 0.68 and 0.70 seconds and a support needing friction 0.97 against 0.62 from 0.64 to 0.69 seconds. Earlier CI without those changes failed that body case and the manner case "a varied close after two steps leaves both landings on their written beats".

`AutoMovieMotionDance.bodies.test.ts` now plays both scene and leg units, scales the expected displacement independently from the staged body size and checks the landing rates and the order of the departures, midpoints and landings. The scene case also failed in earlier CI. Motions and Kinematics still need to resolve the reported acceleration and support failures and pass both forms in the full suite.

The earlier `footfallsOf` lookup only allowed a hold to end at the next departure on that side. For example, the left toe could not release at the right landing before a later left step. The test now compares that release with a hold to the next left departure and an open hold. The compiler must name an unknown release. The signed reserve check moved to `kinematics/src/services/AutoMovieKinematicsMassSupport.boundary.test.ts`. `internal/test/staging/placeAthlete.test.ts` checks the four actual patches, normals, mass and stature independently. The staged couple declares the closing turn as a sum of two half turns. `AutoMovieMotionDance.test.ts` checks a numeric turn and a sum at the final hip goal.

Earlier CI was reported to have Dance failures. It does not verify the new inputs or the changed staged and showcase callers.

The consumer cases in `executable/cases/staged/danceCases.test.ts` follow the party step through its three endings, both salsa partners across their pause and the painter and sawyer through different return steps. They read the public clocks and active supports and check the closing hip turn. These new cases have no run yet.

The early toe release was checked only in the declaration. `AutoMovieMotionDance.test.ts` follows that toe through the opposite landing and its next departure in playback, changing only the release beat. `AutoMovieMotionDance.manner.test.ts` checks both feet and the hips at each departure, midpoint, landing and closing stand. These changes await execution and review.

`danceWay.ts` passes the initial release names, each landing’s `until` and the closing facing to the template. The staged steps and their caller checks must retain these references through both changes of foot and the last stand.

In `AutoMovieMotionDance.manner.test.ts`, the left sole is rising between `off one` and `mid one` when the first dance stops. Both landings remain scheduled and the second dancer must still make both steps.

- satisfied: false

# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.sway

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`sharedNumber` binds the moving cycle and closing beats to `@Dance/seconds`. Otherwise an occurrence draw could give the tail a different tempo. `sharedMoment` retains one standing cue and `Passage.repeat` owns each pass’s overlap. In `AutoMovieMotionDance.manner.test.ts`, compare the hip path within 0.5% of leg length and constrained turns within 0.5°. Numbered and compact playback, including the far tail, remain unverified.

In the stationary form, `sway` requested `opens` for the midpoint, first beat and final stand. It also repeated `seconds` in numbered offsets and the total duration. Independent occurrence draws could move a rise off its beat or change the schedule when numbering changed. Give the opening and the last rise one reference each in `clock`. Let `between` locate the midpoint and each numbered fraction of the span, including the half beat after the last pass. `stood` follows that last rise by `closes`. Motions needs a comparison of both numbering choices with drawn durations, zero and multiple passes, and a cut while the feet bear.

The moving form combines the bearing feet, an entry course, a `Passage.repeat` of the hip cycle with `numbered: false` and a closing course. The cycle scales its places by `aside` and `sinks`. The entry requests `opens` once from `begin`. `still` references the midpoint of that span. For a far ending, `dipTail` requests one `seconds` span from the closing course’s begin and `riseTail` references its midpoint. A lateral sway requires `trails`. The hip cycle receives `overlap`. The public aliases follow cycle positions by pass or the closing course. With neither `aside` nor `sinks` there is no hip cycle. In either form, `numbered` controls only the public `beat` and `up` names.

`AutoMovieMotionDance.test.ts` reads the cycle, beat and rise names, bearing parts, free parts, the opposite poses and the trail. "sway uses one clock with and without public names over %i passes" (line 156) compares the clocks of the two forms over 0, 8 and 16 passes on the declarations alone. Lines 218-227 inspect the goals for overlap 0 and 0.35. `AutoMovieMotionDance.bodies.test.ts` plays one-pass sways with `aside`, `ends`, `trails`, `sinks` and `free`, and `AutoMovieMotionDance.manner.test.ts` varies `opens`, `seconds` and `closes` with no pass. A local run passed "a sway goes aside and down as far as it is asked to, without a jump at its beats" and failed "a lowered sway meets every statement and brings the hips to each side on its beat": the balance relation missed by 1.6 to 42.1 mm from 0.83 to 1.87 seconds, around the rise beats. A later local run passed the lowered sway (1 passed, 3 skipped). Earlier CI without the later changes failed the lowered sway.

`AutoMovieMotionDance.test.ts:201-216` checks that `still` and the numbered `beat1` reference the entry course directly for a drawn opening. A moving sway takes those aliases from `way/enters` (`AutoMovieMotionDance.ts:277-288`). `AutoMovieMotionDance.bodies.test.ts:86-113` checks the root and soles at `still` and four beat and rise pairs.

In earlier local checks, the clock cases for 0, 8 and 16 passes and the entry alias case passed. They check declarations only.

Earlier CI ran 29 cases in the three cited Motions test files. 26 passed and 3 failed. The lowered sway, steps to scene beats and varied close after two steps failed. The lowered sway received a `nearest` balance answer with a remaining gap of 0.042115906 m at 1.841554 s.

`AutoMovieMotionDance.bodies.test.ts` compares two vertical passes with and without numbering, at zero overlap and at 0.35 s overlap. It checks the ordered events and both sides of the joins. Both overlap cases passed. The lowered sway failed in earlier CI. Motions still needs to resolve that case and pass the full suite.

The varied sway compared positions at the dip and rise alone. `AutoMovieMotionDance.manner.test.ts` also checks ordered events and one-sided rates from the entry hold through the closing stand. This change awaits execution and review.

`danceWay.ts` gives the side-to-side sequence three passes with a far ending and the centred sequence seven passes. Returning to stand in one form cannot establish the other’s last support or the trailing motion.

In `AutoMovieMotionDance.manner.test.ts`, the interruption falls halfway from `still` to `beat1`, while the hips travel sideways and down. The control must still sway over planted feet and rise.

- satisfied: false
