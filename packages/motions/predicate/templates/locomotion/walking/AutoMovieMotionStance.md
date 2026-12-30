# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.still

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionStance.ts` maps both heels and toe pads through `foothold` with `stood` or the starting instant. It passes those frames and holds in order to one `Contact.bear` with the supplied duration and cut. `balanced` selects the body or an empty list, and a null duration leaves the stand open. `AutoMovieMotionStance.test.ts` compares the balance count for both choices. All four held frames read one `@Contact/stood` cue or the named `@Contact/begin` by default. A plain start passes through unchanged.

`AutoMovieMotionStance.test.ts` reads seconds, bearing parts and balance with `balanced` true and false. `AutoMovieMotionStance.bodies.test.ts` plays one stand that goes on from another and calls `assertJoined` at `first/begin`, `first/end` and `rest/begin`, and `AutoMovieMotionStance.manner.test.ts` varies `lasts` through `checkVaried` (both seeds, fresh replay, two table rows).

The still manner case previously passed in a seven-case local selection with walking transfers. The standing handover passed twice, including once among the eight standing and tapping checks.

Earlier CI ran 11 cases in the three cited Motions test files. 8 passed and 3 failed. The foot-by-foot stance, single step and varied toe taps failed. The sole taps under a manner and both standing cases passed.

In an earlier run, all five standing controls for this declaration passed. The two substitutions use the small and tall athletes. An independent elbow lift passes 30 degrees as the first stand is interrupted at 0.5 s, then reaches 60 degrees. Four incoming contacts give way to four new contacts at the same heels and toe pads. The original end stays at 1 s. `assertMovingCut` checks the moving palm, both sides of each rate against coordinate changes, event order and active relations.

The isolated handover does not establish the complete result of the shared stance suites. Motions still needs the current contact and variation cases together with the moving handover, including the standing contacts used around a pivot in `AutoMovieMotionSocial.test.ts`.

At the handover compare all four held sites in the standing frame, with displacement and size errors at most 0.5% of the corresponding rest sole length and full rotation within 0.5°. Check continued balance only when requested and compare its support margin by the declared constraint.

`still` now uses `@Contact/begin` for all four held sites when no standing cue is given. Motions still needs a named start with an offset compared against a separate override on both feet.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.into

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionStance.ts` gives `stanceWays.into` the authored first side and the supplied left and right placements. `beatsOf` follows `still` with a load, lift and landing for each present side in that order, then `stance`. The lift approaches from its own release. The second heel releases at the first landing and its pads at the second transfer. An omitted side keeps its heel and pads. With neither placement, balance continues directly to `stance`. The final hip and optional chest pose and hanging arms enter the same `Passage.course` as the continuing footholds and balance. `landing` binds each varying horizontal displacement by side and axis for the lifted and planted foot. If the chest follows the hips, `stanceOf` uses the same horizontal hip bindings for both goals. Explicit chest coordinates remain independent.

`AutoMovieMotionStance.test.ts` reads beat order and bearing parts with one and both feet going. The declaration cases check the delays and supporting sites. They verify the right sole goal's held height for lifts of 0.05 and 0.12 leg lengths. They do not measure that height in playback. `AutoMovieMotionStance.bodies.test.ts` plays "a stance is taken foot by foot, with the hips lowered over it" and checks the root and both soles with `assertCourseJoins`.

The entry height and timing declaration checks previously passed in a local selection of 39 cases.

Earlier CI ran 8 cases in the two cited Motions test files. 6 passed and 2 failed. The foot-by-foot stance and the lift and sink of a single step failed.

`AutoMovieMotionStance.test.ts` checks both leads, the support transfer when both feet move and the contacts held from the separate `stood` frame when only the second foot moves. Both cases previously passed among six selected stance declaration checks. The checks leave the measured support margin in playback unresolved.

`AutoMovieMotionStance.bodies.test.ts` checks both toe departures and both sole landings with `assertSupportRate`. `AutoMovieMotionStance.manner.test.ts` varies loading and the two halves of a left step on a smaller rig and checks the height, landing and one-sided rates. Seven declaration cases previously passed. The new case follows separate but equal draws by identity from `lifts`, `lands` and `settles` to `lift0`, `set0` and `stance`.

In an earlier run, both leads lacked an explicit departure for the raised sole. `stanceWays.into` now starts each lift at its own release, `loads` or `loads1`. In a later run, all 11 selected stance and stagger declaration cases passed. This also changes the entry into wide stances in `repeatedExercise.ts`. That consumer needs playback verification. Missing proof: the earlier two-foot case failed before these checks with a support margin of −14.5004 mm at 1.63 s and a 121.040 mm contact error in z at 2.35 s. Motions and Kinematics must resolve these misses and verify both cases.

`AutoMovieMotionStance.bodies.test.ts` now compares one-sided rates at the moving beats through the second placement. The declaration controls in `AutoMovieMotionStance.test.ts` remove the first placement and require the opposite sole to take the first available slot while the original heel and pads stay on the stated stand. `AutoMovieMotionStance.bodies.test.ts` measures both sole lifts against the rest span of the rig at 0.054 legs with a spread of 0.032 and checks the two vertical answers. The first swing cut at 0.6 s releases just the other heel and toe pads. `AutoMovieMotionStance.test.ts` checks the standing reference, a chest that follows the hips and one with a separate depth and an open lateral axis. The contacts must agree. These changes remain unverified.

The earlier selection passed the declaration checks for foot order and lift. `stanceWays.into` wires each lift to its own release. The second heel leaves at the previous landing while its pads remain to the next release. After the first swing is cut, the original placements at 1.1 and 2.4 s must still bracket the second transfer at 1.8 s. The full two-foot transfer, cut and `repeatedExercise` consumer still need verification against the support and contact errors above.

Motions needs the resulting sole and chest frames measured independently of lift height. Vary one side or one hip component at a time and keep an explicit chest placement unchanged.

Use each rest sole length for the 0.5% displacement and size limits at lift and landing. For the final hip and chest positions use the original trunk length in standing coordinates. Bound shortest rotations including twist by 0.5°. The loaded foot, heel release and pad transfer must still follow the authored order.

`standingAt` gives `into` the named `@Passage/begin` by default. Motions still needs both support changes measured from that pose with a displaced start.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.step

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionStance.ts` and `stanceWays.step` send `still`, `loads`, `passes`, `plants` and `over` to `Passage.course`. The moving foot releases at `loads`, lifts from that beat toward half the stated horizontal offset and bears at `plants`. The rear heel ends there and its pads continue. Both swing beats carry a half-weight expression over `swings`. `standsOn.massOver` receives separate sole shares for `landingShare` and `share`, with their complements on the rear pads. The compiler resolves the lift in leg lengths and the sink as a declared length, in metres for a plain number. `landing` shares the horizontal components between the half-displacement goal and the contact. `@Passage/sinks` binds the vertical offset for `plants` and `over`, leaving their mass shares independent.

`AutoMovieMotionStance.test.ts` reads beat order, seconds and bearing parts. `AutoMovieMotionStance.bodies.test.ts` plays "a step lifts the foot over the ground and sinks onto it" and uses `assertCourseJoins` for the full step.

The sole height and mass weights declaration checks previously passed in a local selection of 39 cases.

Earlier CI ran 8 cases in the two cited Motions test files. 6 passed and 2 failed. The foot-by-foot stance and the lift and sink of a single step failed.

`stanceWays.step` accepts staging numbers for the four durations and states half the swing for each of the rise and descent. `AutoMovieMotionStance.manner.test.ts` uses a body draw for the shared swing, checks equal halves, the 0.2 m advance and the rate of the planted sole. `AutoMovieMotionStance.test.ts` checks the mass frame and both support weights for landing shares 0.3 and 0.6. In an earlier run, seven declaration checks passed. They distinguish equal but separate draws for standing, loading, swing and recovery. Both halves of a swing carry the original draw at a factor of 0.5. Missing proof: the earlier lift and sink case failed before its joins. A separate selection passed 28/28 declarations, including the checks that all four varied times reach the intended beats and both swing halves refer to the same body draw. The single-step play still failed before the rate checks. The varied step alone exceeded the local cap. Motions and Kinematics must verify the contact rates on both bodies and resolve the failed playback.

`AutoMovieMotionStance.bodies.test.ts` compares the rates at loading, passing and planting to one-sided changes in the displayed pose. `AutoMovieMotionStance.test.ts` checks that the landing share changes the two weights at planting while the final transfer retains its own share. `AutoMovieMotionStance.bodies.test.ts` checks the 0.086 leg lift at `passes` against the 0.032 leg spread and requires the named vertical answer to be `met`. The 0.6 s cut must remove the opposite heel and pads before planting. A diagonal step tests the horizontal midpoint and two sink depths. The hips must stay free vertically through passing and descend at planting and transfer. These changes remain unverified.

The earlier selection passed the authored lift and landing share. `stanceWays.step` keeps the half swing on the original draw while `plants` and `over` have separate weight declarations. At the 0.6 s cut the rear heel and pads must each release once with no later contact, even though `plants` and `over` remain scheduled at 0.9 and 1.2 s. The moving foot height and rates under load, interruption and varied swing still require playback.

Motions still needs the midpoint, planting, both mass targets and the final hip height under variation. A new sink may affect the vertical goals without changing either horizontal placement or the support clock.

Compare the lifted sole in the initial foot frame and the lowered hips in the initial pelvis frame. Limit position and size errors to 0.5% of rest sole and leg lengths respectively and complete rotation errors to 0.5°. Check the two support shares and the remaining rear pad contact on their own terms.

`standingAt` gives `step` the passage beginning or the explicit standing reference. Motions still needs the first two contacts and raised sole compared when those two instants differ.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.tap

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionStance.ts` binds `Passage.repeat` to `goes/over` and the return course to `beats/end`. The opposite heel and pads stay down. A toe tap also keeps its heel and declares `heelShare` with the complement over the other sole. A sole tap shifts all weight to the other foot and declares a new bearing interval from `tap` through `rested` in each pass. Only that period includes `rests`. The repeat receives `overlap` and the half-cycle lift as declarations. The outer numbered aliases reference pass indices and do not duplicate the action. The return restores the lifted contacts and names `home` as `end`. `@Stance/stood` keeps one variable observation across both courses and every intervening pass. The overlap remains a separate input to the repeat.

`AutoMovieMotionStance.test.ts` reads `toes` and `sole` beat order, seconds and bearing parts, `AutoMovieMotionStance.bodies.test.ts` plays both and calls `assertJoined` at `still`, `over`, both lifts and taps, the sole rests, `home` and `end`, and `AutoMovieMotionStance.manner.test.ts` varies the wait, transfer and return through `checkVaried`.

"a tap cycle can keep %i passes without numbered instants" (`AutoMovieMotionStance.test.ts`) reads the clocks of the unnumbered form on the declaration alone. The toe overlap cases check the declared overlaps of 0 and 0.35 and the 0.6 and 0.4 support weights. The tap case passed in earlier CI. The current suite remains unverified. Earlier CI without the later changes failed "a manner varies the wait, transfer and return while the toes taps twice".

The toe support and overlap declaration checks previously passed in a local selection of 39 cases.

`AutoMovieMotionStance.bodies.test.ts` plays two sole taps with overlap 0.2 both with and without numbered aliases. It compares the instants within 1e-8 s and checks each beat's share of its actual period, the pass indices, planted foot and lift height. `assertJoined.ts:18-28` matches each compiled instant to its event by path and pass.

Fixing the period to 0.55 s missed by 4.53 to 4.96 ms in a local experiment. With the authored preference restored, all eight selected standing and tapping checks previously passed, including the two unnumbered sole passes. The selection did not include the separate toe manner case.

Earlier CI ran 11 cases in the three cited Motions test files. 8 passed and 3 failed. The foot-by-foot stance, single step and varied toe taps failed. The sole taps under a manner and both standing cases passed. The varied toe tap missed `touch0` by 8.859 mm in x near 0.77336 s.

In an earlier run, seven selected cases passed. With `heelShare: 0.4` and both 0 and 0.35 overlap the numbered and unnumbered two-pass toe tests check ordered events, equal clocks, both feet on each side of the beat, a planted heel and the rise and fall of the pads. Missing proof: the separate toe manner case still has the unresolved contact miss above. Owner: Motions and Kinematics. Repair: verify continuous support under variation and pass the manner case.

`AutoMovieMotionStance.test.ts` changes the heel share from 0.15 to 0.4 on each side. It requires the heel and opposite sole weights to change while the tap cycle, times and supporting parts stay identical. `AutoMovieMotionStance.bodies.test.ts` compares rates at the lift, tap and rest beats. `AutoMovieMotionStance.bodies.test.ts` stops the first toe lift at 0.6 s. The heel and both parts of the other foot must release at that instant even though the first `up` remains scheduled for 0.7 s. Both leads and two lift heights test the toe joint and the whole sole separately, including the toe joint returning to its standing height. These changes remain unverified.

The earlier selection passed the two overlap settings and both sides of the heel-share control. That result does not determine the varied heel contact through the cycle. The interruption also checks both `up` and `tap` events by pass index against all four numbered aliases. The toe manner miss, numbered and unnumbered motion and cut in the first lift need a current playback result.

Use the rest sole length for displacement and size error at each toe or sole lift, with a limit of 0.5%. Measure in the support frame and compare the full rotation within 0.5°. Keep the heel load, exact event aliases, rest interval and change in rate across a tap independent of spatial error.

`tap` binds `@Stance/tapCycle` and, for a sole, `@Stance/soleRest`. The preferred period and contact shares use the same sum. For toes the mass frame uses `@Stance/heelShare` at the tapping heel and its complement at the other sole. `sized.place` supplies the lift in leg lengths. Motions still needs both modes compared with independent draws at the landing, rest and release.

- satisfied: false
