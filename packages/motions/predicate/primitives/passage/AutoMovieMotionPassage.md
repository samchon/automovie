# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.steps

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States ends that take turns in one cycle: each contact with its shares of the pass, optional limb bases, contacts beside the passes, a carrier way and balanced bodies. Order, phases, places and period are authored, `shareOf` turns shares into instants and the motion between contacts is left to the compiler (`internal/statement/shareOf.ts`).

Each pass counts from the cycle's `begin`, offset by `loads`; a contact's `from` and `to` are shares after the end's phase. A hanging end approaches from the previous pass's release of its own contacts (`edge(..., "end", -1)`), so a swing references the event that lets it go. `end` follows the last pass, and `carrier`, `rests` and `balanced` reference `begin`, `arrives` or `end`.

`AutoMovieMotionPassage.test.ts` plays two to six ends, a stand past a pass, "a limb comes to its values over a ramp...", end `symmetries`, contacts before, after and beside the passes while a hanging tip waits for its pass, and "steps reports the unreachable tip contact". `AutoMovieMotionPassage.manner.test.ts` varies the period of a stepping act through `checkVaried` (`internal/test/staging/checkVaried.ts`: seeds 7 and 19 with fresh-session replay, then two table rows) and checks the tip's places in both passes, and uses `assertJoined` at the pass border and at `goes/end` (`assertJoined.ts:10-56`). In an earlier local run, that file passed 5 of 7 cases; the failures were the jump and turn cases, not this one.

Earlier CI ran 57 cases in the two cited Motions test files. 52 passed and 5 failed. All five failures exercised `jump`, including the four unsupported turns in both directions with fixed and preferred timing.

`AutoMovieMotionPassage.test.ts` checks both sides of the first swing at 0.6 s, the resting trunk and zero forward speed 0.25 s before the final pass ends, and the shifted contact in the turned table's axes. These cases passed in two earlier checks.

`settled` discarded the directional term of a placement in `over` or `rests`. A correct foot contact therefore did not establish the requested position of the carried frame. Motions must preserve the shift separately from the cycle shift and leave omitted position axes open.

`steps` now passes staging numbers through `shareOf` for contacts, limb keys and the overlying pose. `settled` shifts the carrier axes by `place.along` before applying the requested coordinates. A final `rests` wish with an explicit arrival uses `goalInterval` so the pass endpoint remains a wish if both names coincide. Verification still needs the last support and displacement of the carrier independently of the end's contact.

An external `arrives` with a variable offset appears in both `carried` and `settled` when a carrier and a rest are present. Those statements can draw separately. Motions must preserve one handoff and distinguish equal unkeyed shares on separate limb keys.

`steps` uses `sharedMoment` for `arrives` only where a path hands off to a rest. `standing` distinguishes the two unkeyed contact shares. `swung` names each variable key time by limb and index and reuses the endpoint references for the base interval. The member pass owns those inputs. The last standing site and the carried frame need separate displacement measurements in the reference axes and a check of the held attitude at handoff.

A contact beside the cycle forwarded both time references without distinguishing their fields. Two independent unkeyed offsets on the same instant can therefore acquire one draw in `readMoment`. The original references, including any explicit draw keys, must retain their meanings.

`AutoMovieMotionPassage.steps` now assigns separate names to unkeyed fields in `beside` through `sharedMoment`. A missing end remains open. The Walk and Carrying consumers still require playback with independent offsets on one instant, explicitly keyed offsets and a null end.

`sharedMoment` and `clockNumber` relied on `varies` to search arbitrary nested inputs before naming an offset or a share. This made declaration assembly inspect a whole expression to choose the binding. The declaration should keep its named endpoints and leave the contents of staged expressions to the compiler.

The shared helpers now select a declaration by its public variant. `sharedMoment` wires the offset or the two endpoints and share of a `between` reference. `clockNumber` preserves explicit draw keys and table choices, and `sharedNumber` binds a compound expression intact. No helper searches through the numeric expression to decide which draws it contains. The Legs and Walk callers still need checks for equal distributions, an already shared field and a staged pass boundary.

The `over.share` of a member and its exceptional `before` or `after` contact ends still lacked independent field names. With a body draw and the same reference in two members, a field can acquire the draw of the other member. The cycle supplies a separate scope for each member and each of these intervals.

`besideOf` now names the authored end in the corresponding `before` or `after` member scope. The placement uses `clockNumber` with a per-pass binding for `over.share`. Explicitly keyed draws keep their keys. The first and last partial passes still need independent playback with opposite phases and a common body.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.repeat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States parts that pass through authored positions, touches and joint bases in every pass of one cycle; each position after the first approaches from where the previous one is left, and the first from the previous pass, so the phases reference those events. Shares, values, periods and each part's `overlap` are required inputs. With the default `numbered: true` an alias instant is emitted per position name and pass; `numbered: false` omits these public names, which a reference with `pass` can express, and they add no motion.

`AutoMovieMotionPassage.test.ts` plays touches within a pass and over the border of two, bends, joint bases, an end at its target, part `symmetries`, `named` frames, "a part can stop at its middle position or carry speed through it by an authored share" with an `overlap` of 0 and of a sum, "a repeated balance bears weight only over the middle half of each pass" and a missed position. `AutoMovieMotionPassage.repeat.test.ts` reads touch and balance clocks across a pass, reports colliding alias ids, plays "the numbered moments are names alone while a joint goes through its positions" (`numbered: false` against numbered, comparing lift values at nine sample times from 0 to 2.2 s and checking four joins only on the numbered play (`AutoMovieMotionPassage.repeat.test.ts:104-127`)), and reads that an `overlap` stays in its part and within one pass and that roots and bends set out from the same reference. `AutoMovieMotionPassage.manner.test.ts` varies the period and the reached value, and separately the period of a repeated balance, through `checkVaried` (both seeds, fresh replay, two table rows), checking joins at `way/high0`, `way/back0`, `way/high1` and `end` for the bend. The balance case checks contiguous `met` intervals and planted height (`AutoMovieMotionPassage.manner.test.ts:117-174`). All 8 `AutoMovieMotionPassage.repeat.test.ts` cases passed in two earlier local runs.

`Dance.sway` plays `numbered: false` and the `root` of positions in `AutoMovieMotionDance.bodies.test.ts:86-113` (`AutoMovieMotionDance.ts:335-351`); the case checks public beats, rises, support count and sideways displacement. It does not compare the inner cycle clock with a separately authored root trajectory. Before later source changes, it passed locally and failed in CI.

Earlier CI ran 68 cases in the four cited Motions test files. 61 passed and 7 failed. Five failures exercised `jump`. The lowered sway and the steps to scene beats also failed in the Dance body tests.

`AutoMovieMotionPassage.repeat.test.ts:178-204` compares 8 and 16 passes. The unnumbered form reads each position name once, emits no aliases and retains the same cycle. The numbered control emits 16 and 32 aliases with the correct scoped names and pass indices. Both previously passed locally. Lines 260-286 passed. A root wish moves a fixed post out by 0.05 m and back twice. All four goals were met and both sides of each join agreed.

`AutoMovieMotionPassage.repeat.test.ts:206-258` previously failed locally. Changing one part's overlap from 0 to 0.2 preserved both clocks and the other part's rates. The moving bend continued through the first mark and stopped for the hold and reversals. With positive overlap inside the pass it still moved at 0.03569834 deg/s on both sides of 2 s and 4 s, including the final stop. The first approach references the preceding departure without overlap (`AutoMovieMotionPassage.ts:777-780`). The reversal correction in `approach-laying/layTrack.ts` extended past the next resting target. The Kinematics fix bounds that correction by the time left before that target. The Kinematics owner ran the public overlap case again. It previously passed at both pass boundaries.

All 21 primitive repeat cases passed in earlier checks. The two amended cases also passed separately. `AutoMovieMotionPassage.test.ts:927-992` now checks the named tip within 2.5 mm for a 0.5 m bar, both mirrored bends within 0.5° and the error along Z against the actual tip of an arm whose two bars cannot span 3 m. The Dance checks above cover separate template claims.

`taken` and `touchesOf` both call `shareOf` for normalized shares. At zero the helper discarded a stated `of`, bypassing the positive-total requirement at the beginning of a contact or balance interval. The existing pass and overlap cases cannot establish the diagnostic for that input.

`shareOf` keeps the divisor on zero shares. In `taken`, `after(name, arrival, 0)` and the named departure own the varying clocks. Root, named placements, ends and bends refer to those names when the share varies. The next approach starts at that same departure. The optional numbered aliases remain outside the cycle. `settled` retains a directional offset on each placement. The earlier numbered comparison does not prove per-pass draw identity or the new offsets.

A part's one `overlap` is copied into several goals. An occurrence draw can differ between those goals. A binding on the enclosing group alone would instead keep one value through all passes. Motions needs a pass binding for the part and for each repeated total.

`taken` now supplies `@Passage/overlap` with `pass: true` to later default approaches of one member. Explicit end approaches keep their overrides. Each position and support span gets its own total, with the same denominator at its two numeric boundaries. `touchesOf` uses one further total per contact. `clockNumber` distinguishes limb keys without changing the public position aliases. The interrupted and numbered playback cases have no current comparison of the two members' rates, contact times, gaps and replayed choices across passes.

A named position clock is an instant without its own body. A table on its arrival or departure could therefore miss the member's manner, even though the overlap and the divisor already belonged to that member. `taken` also allowed a position beyond the pass by using the contact clock's `passed` rule. Position shares must stay inside their pass. A contact or balance span can still cross the boundary.

`taken` binds arrival and departure once per pass under the Passage label. A reference keeps its full moment and a duration uses the declared pass divisor. The position goal and the next approach refer to those named instants, including when departure coincides with arrival. The cycle receives the member phase unchanged. Playback still has to establish the placement, overlaps and clocks across passes with staged values.

`taken` and `touchesOf` gave both boundaries of a support or contact interval permission to cross the pass boundary. A numeric `from` larger than the total could become a start in a later pass instead of a finding. Only the end may extend into a later pass. The compiler must make this decision after resolving the divisor.

`taken` gives only the numeric balance end permission to span passes. Its contacts use the same rule in `src/internal/statement/touchesOf.ts`. Explicit instant references pass through with their authored timing. The Exercise and Workout consumers still need checks of the last pass, a support interval spanning two passes, an out-of-pass start and the resulting findings.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.jump

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the contacts that bear before and after, the low pose, the pose in the air, the times and optional turns. `low` counts from `begin`, `leave` from `low`, `land` from `leave` and `end` from `land`; the air pose is a declared share `between` `leave` and `land`. The `leaves` contacts end at `leave` and the `lands` contacts begin at `land` with an approach from `leave`. Flight height and take-off speed follow from weight in the compiler, and no ballistic value is computed.

`AutoMovieMotionPassage.test.ts` plays a four-legged walker's parabola, its stand before the act, `turns` of -1, 0 and 1 on fixed and preferred clocks, finite `lasts`, empty `leaves` and `lands`, `named`, `joints` and `free` poses, a slider brought to a named place and another to its base before takeoff, and an unreachable landing. `AutoMovieMotionPassage.manner.test.ts` varies the crouch and the flight through `checkVaried` (both seeds, fresh replay, two table rows), checks the flight's height and compares poses at `low`, `leave` and `land`; `assertJoined` checks rates for finiteness at changes, impacts and relation events and compares them elsewhere. Two earlier CI runs failed "jump covers turns, finite lasts, named/joints/free poses" and the four "an unsupported turn keeps its flight and landing clocks" cases. The later run reported missed trunk support and a missed `knee1` acceleration.

An earlier run differed by 2.8 mm on fresh replay. The later run below did not reproduce it.

Earlier CI ran 57 cases in the two cited Motions test files. 52 passed and 5 failed. The four unsupported turns and the combined pose and turn case failed. Across all 181 Motions files, that run recorded 1,661 passes, 82 failures and 8 unfinished cases. Another CI run covered the same 1,751 cases. Only the front and fours floor sequences changed from unfinished to failed. The other 88 cases that did not pass had the same diagnostics apart from stack frames. Neither run covered the expanded local tests.

`AutoMovieMotionPassage.test.ts` checks the root pose at takeoff, the airborne beat and landing. Both sides of the airborne beat agree with the ballistic velocity. On the ground side of each contact it compares the root rates with the returned path, verifies all four planted feet and checks the sign of the vertical velocity change. In an earlier run, this passed along with six turn and clock combinations and the combined pose and turn. The varied jump with fresh sessions previously passed.

Earlier CI failed both directions of the unsupported turn with both fixed and preferred clocks, plus the combined pose and turn. The clock alone cannot establish a supported landing or a full turn. In `AutoMovieMotionPassage.test.ts`, `checkTurn` now reads the active feet and positions on both sides of liftoff and landing, checks release at the end and distinguishes a complete turn by the yaw at 0.6 and 0.8 s. The combined case also checks the named pose, knee range in flight and the transfer from `holds`. Kinematics owns the turn and support limits. The new checks and affected consumers remain unverified.

The split landing control formerly accepted any positive distance reported for either foot. The targets are 6 m apart. The two 0.6 m legs and the 0.2 m between their hips can span at most 1.4 m. The test now checks that bound and the resulting minimum combined miss of 4.6 m at landing. `internal/test/staging/assertRelationGap.ts` compares each reported distance with the returned foot at its worst instant and checks the largest distance against the error for that relation. These checks await execution.

In `src/internal/statement`, `act` keeps the public moment names and limits the inner `way` by `until`. `comes` binds a named clock exactly or leaves its preferred duration to the scheduler. `lasts` omits the end for an open landing. `joined` preserves contact order and the author's directions and load. `facing` reverses the second site's normal and `approached` refers to departure unless the author supplies the approach. `stood` passes the two poses through `based` and `posed` without evaluating their keys. The local `turned` passes the axis, count and held directions to a goal at landing. The acceptance of the turn is a separate question from the landing time. The signed clock cases need to require the turn answer itself, including the requested landing heading. The Social consumer passes its jump to this same declaration.

An earlier targeted Vitest run including the turns, combined pose and split landing stopped before any case result. The changed landing controls have no passing result from that run.

For each clock and signed count, including zero, and for the combined pose, `checkTurn` now requires both `turnY` and `turns` answers at landing. It checks the vertical component of the returned rotation vector within 0.5 degrees in addition to the two airborne headings. The combined low pose uses its declared 0.01 m spread. These controls and the jump consumers still need results on the same revision and independent review.

The six signed cases also inspect the four clock bounds, the airborne share, both sites and intervals of every foot, the approach from departure, the turning frame, axis, count and held direction. The turn answers are checked by `assertTurn`. The Social caller uses this primitive. The airborne Jump template instead uses `course`. An earlier interrupted run produced no result for either jump. These added assertions have not run.

`IJump.IAir.share` accepts only a literal fraction even though `IAutoMovieInstantBetween.share` can refer to a manner table or a draw. A caller that computes an airborne instant from the nominal flight loses the dependency when `land` moves. Motions must pass the fraction to the one `air` instant. Neither the signed turns nor the split landing above establishes the effect of a varying fraction.

`jump` now places the staging number `air.share` once on the `between` reference that defines `air`. The pose and its keys use `air` by name. `joined` receives the departure as the approach origin for each landing and preserves an explicit override through `approached`. `settled` uses the authored displacement in each pose's local axes. The shortest orientation difference at landing must stay within 0.5 degrees where the full attitude is held. The signed winding and change of support need separate observations because the same final attitude can follow different turns. There is no same-revision result for the deferred share or shifted poses.

`air` names the intermediate instant but has no body of its own. A table for the airborne share can therefore lose the jumping body's manner when the manner selects by body. The enclosing act owns this share and supplies its context.

The act now binds `@Passage/air.share` for the body and manner that own the jump. The named air interval uses that binding. The signed turn and the landing pose remain compiler declarations. The airborne interval, unsupported turns in both directions and landing still require playback on this revision.

The group binding for `air.share` can bypass a manner selecting the `air` instant itself. The new single-body association for numeric instant fields lets `air` own its one share and keep direct selection.

The `air` declaration now carries `air.share` directly. `numberBodyIds` in the Kinematics staging reader provides an unambiguous body for the instant without changing its address. A named `air` manner and a body-wide manner still need comparison through the takeoff, flight and landing.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.course

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

For a contact or support interval, two separately authored external references can have identical unkeyed offsets. The clock draw key includes the canonical reference, so these two endpoints could draw the same value in a single statement. `course` now sends each external reference through `src/internal/statement/sharedMoment.ts` with separate `from` and `to` paths under the contact or balance id. Strings name beats directly. The ordered `boundaries` list gives both the preceding clock bound and the start of each joint base, including `begin` for the first beat. Motions still needs the interval case with identical unkeyed laws compared against explicit keys and shared numbers, including a reversed interval finding when the end precedes the start.

A zero first stand can tie `begin` to `still` even when its duration comes from a table. Previously `course` required a separate approach from `begin` to that same instant. `posed` now passes `omitAtArrival` to `settled` for root and named frames. Each `valued` bend with `sets` gets the same option. The public `IAutoMovieStagingGoal.IApproach` lets the reader decide coincidence. A distinct departure still constrains the approach. A null `sets` adds none. Free goals keep their own approaches, and neither a turn nor a contact loses its departure.

The passing and restart cases in `AutoMovieMotionPassage.test.ts` distinguish continuous travel from a stop with a positive approach. They do not establish that a zero first stand leaves the pose in force without an extra approach. Motions needs this comparison for both a literal and a table row, with the next pose at a distinct time, before accepting the changed course and its consumers.

States named beats with their poses, bends and turns, the contacts between beats and the spans of balance. Each beat normally counts from the one before by name. An explicit `after` names the origin of the duration while a separate bound retains the order of adjacent beats. The Jump template uses this to declare one duration from takeoff to landing and place the airborne beat halfway between them. The historical runs below predate this branch. It awaits verification. The `end` counts from the last beat, a contact's and a turn's `sets` or `from` name the beat that starts them, and every path between beats is the compiler's.

`AutoMovieMotionPassage.test.ts` plays two hops of a four-legged walker with poses, beats, flights and footholds, "the final frame and size use the panel's local extent" and beats or contacts that cannot be met. `AutoMovieMotionPassage.manner.test.ts` sets length and lift of one course and leaves its neighbour alone, with both seeds, their fresh-session replays and two table rows (`internal/test/staging/checkVaried.ts`), comparing pose and rates at its two beats. That manner case was among the 5 of 7 that passed in an earlier local run.

Earlier CI ran 57 cases in the two cited Motions test files. 52 passed and 5 failed. All five failures exercised `jump`, including the four unsupported turns in both directions with fixed and preferred timing.

`AutoMovieMotionPassage.test.ts` checks positive and negative turns of a freely spinning body at quarter turns, including angular speed. It compares pose and rates across both changes of contact. At a passing beat the measured speed agrees with the change in position across 2 ms. An explicit restart stops there. All five cases passed before the current changes.

Previously, two preferred half flights could consume separate occurrence draws and move the air pose away from the midpoint. `src/templates/locomotion/airborne/AutoMovieMotionJump.test.ts` checks the one duration preference from takeoff, the order bound after the airborne beat and the exact midpoint reference in `assertFlight`. The additional duration origin in `course` and its Jump consumer require same-revision checks and independent review before the previous verdict can be restored.

The unreachable course checked for a positive miss alone. That accepts the wrong distance or direction. Both foot contacts need a comparison with their sites in the returned motion and the corresponding error. The six metre split exceeds the two legs and hip span by at least 4.6 m.

`checkSplit` now relates each displaced foot to its own path and checks the reported distances and errors through `assertRelationGap`. The contact cases repeat the 0.4 and 0.6 s holds with an intervening quarter beat. The expected times are 0.8 and 0.85 s while the release remains at 1.1 and 1.3 s. The tests check the earlier origin, order bound, active contact, pose, release, subsequent lift and answers. Both signs of the free spin require the declared count and the two answers at completion. These controls and the Jump and Strike deliveries await playback.

In `src/primitives/passage/AutoMovieMotionPassage.ts`, `course` labels beat names through `PASSAGE.at`. `src/internal/statement/comes.ts` expresses literal zero as equality, instants as coincidence with a lower bound, and durations as preferences. With `after`, the preceding beat still sets a lower bound while the named origin owns the duration. `Kneel.kneel` uses this branch for `load` to `back` and `up` to `home`. The intervening pose must remain halfway through each resolved interval, even if the solver moves an endpoint.

`joined` preserves contact order, faces the second site and carries the supplied edge data. With `sets`, `approached` supplies the start unless the contact states its own approach. A null end leaves the contact or support measure open. `turned` declares the frame, axis, count and final hold. `based` spans adjacent beats even when the duration starts earlier. `posed` emits root, named and free goals in order before `valued` emits the individual bends. `act` places these statements under the cuttable `way` while the planned instants stay outside it.

For the panel control, require local point error within 0.5% of the reference panel extent, shortest full rotation error within 0.5° and size error within 0.5% of the reference dimension. Check turn count, timing and reported contact gaps separately. A large split alone cannot establish an impossible verdict. Motions still needs the changed Kneel consumer, its unbraced joint goals and all other course consumers on the same revision with independent review.

For a beat with `after`, `comes` expresses one duration and `course` retains the lower bound from the previous beat. `based.ts` now accepts a staging number for each key's `before` and puts its negative in the offset of the named beat. `joined` receives only the contact's `sets` origin. `settled` translates the pose reference by `place.along` and keeps the unspecified axes free. The panel case in `AutoMovieMotionPassage.test.ts` compares the final displacement and measured height separately against 15.625 mm for a 3.125 m reference and the relative orientation against 0.5 degrees. It also compares the opposite quaternion sign. These checks do not establish the new pose, timing or consumer results.

`src/internal/statement/based.ts` preserves the named beat reference and supplies a signed sum for the key's offset. `clockNumber.ts` distinguishes unkeyed offsets by base, beat tag and key index. Literal offsets and explicitly keyed draws keep their original declarations. The order bound is independent of those keys. The panel and split controls still need the complete current consumer run and an independent comparison of the solved keys and the returned gaps.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.turn

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States pivot contacts, balanced bodies and one facing at an arrival; how the body turns is solved by the compiler. The pivots and balance run from `begin` to `end`, `arrival` counts from `begin` and `end` is at `arrival`. When a pivot states a `hold`, the builder opens `turnY` in it, which is what turning on the pivot means and depends on no body; `approach` defaults to starting with the act unless the author states one.

`AutoMovieMotionPassage.test.ts` plays a walker turning on its feet with and without a stated hold, an authored `approach`, empty `balanced` and a facing that conflicts with planted feet. `AutoMovieMotionPassage.manner.test.ts` varies how far and how fast it turns through `checkVaried` (both seeds, fresh replay, two table rows) and checks pose at `arrival`. `assertJoined` compares rates unless the body has a change, impact or relation event, when it checks finiteness.

A fresh session differed by about 1e-15 in a local run. The turn and ride manner cases previously passed with exact replay.

Earlier CI ran 57 cases in the two cited Motions test files. 52 passed and 5 failed. All five failures exercised `jump`, including the four unsupported turns in both directions with fixed and preferred timing.

`AutoMovieMotionPassage.test.ts:1085-1107` checks a 12° facing and an invalid −348° facing. The latter produced a range finding instead of the expected turn. A held rotation vector beyond 180° is ambiguous (`packages/interface/src/staging/term/IAutoMovieDirections.ts`). The test now requires the named rejection and checks that the walker keeps its heading. All six turn cases previously passed, including both fresh-session replays.

`AutoMovieMotionPassage.test.ts` compares the missed 170° facing with the Y component of the returned rotation vector within 0.5°. `assertRelationGap.ts` reads the feet at the reported worst times and compares the reported pivot separations with the planted points within 1 mm. The combined conflict case previously passed.

A pivot may hold a position while the facing wish specifies an additional shift in the reference axes. `settled` omitted that shift. The measured yaw and pivot separations above cannot establish the position of `faces` for that input.

`settled` now applies the directional term in the facing reference axes. Its approach, pivot intervals and open turn about Y remain independent. The pivot conflict must still report the measured angular miss even when the reference origin moves. No playback result for this combination is available.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.ride

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the joins to a carrier, the carrier's way, balanced bodies and the pose when seated; following the carrier follows from the joins. The shared `supported` helper maps each seat to one relation from `contact` to the end and passes the carrier path into one path statement, and no seat or offset is computed.

`AutoMovieMotionPassage.test.ts` plays a rider on a cart, non-empty `balanced`, a seated `pose` and a missed seat, and `AutoMovieMotionContact.test.ts` compares the shared emission with `bear` and plays an offset seat on a translating and turning deck. `AutoMovieMotionPassage.manner.test.ts` varies how long a ride lasts through `checkVaried` (both seeds, fresh replay, two table rows), checks the cart's arrival and the rider's seat, and compares the joins at `end`. In an earlier local run, that file passed 5 of 7 cases; the failures were the jump and turn cases, not this one.

Earlier CI ran 95 cases in the three cited Motions test files. 90 passed and 5 failed. All five failures exercised `jump`, including the four unsupported turns in both directions with fixed and preferred timing.

`AutoMovieMotionPassage.manner.test.ts:253-282` varies the time of mounting independently of a one-second ride. In an earlier run, the new case passed for both seeds and table rows. The seat and the rider were at rest on both sides of contact, with the rider on the seat and travelling 0.8 m by the end.

In an earlier run, the other four Passage ride cases passed, including the balanced rider and unreachable seat. The two declaration sizes and a translating, turning deck in `AutoMovieMotionContact.test.ts` passed. The initial comparison of the unreachable seat used the largest separation. The failed meeting reports the first direction outside tolerance. `assertRelationGap.ts` verified that direction against the two returned sites.

The seat follows the carrier through `joined`, but the rider's pose passed through `settled` without `place.along`. A correct rider-to-seat distance does not establish the separately shifted pose. Both the omitted shift and the base interval on coincident mounting need coverage.

`supported.ts` leaves the seat relation on its own interval. For a symbolic mounting time, `leading` gives the base the stay as its interval at coincidence and `stood` marks the pose approach for omission there. The rider's offset now goes through `shifted` in `settled`. The previous moving-deck observations do not prove the coincidence and local offset together.

`based` preserves the reference to the mounting instant and gives independent unkeyed key offsets separate names. The deck case must compare the rider in moving seat axes on both sides of release and include the full attitude for a fixed seat. The balance result remains a separate requirement.

The supporting pose also reaches `stood`. Comparing the text of two names cannot determine whether an approach is empty after retiming. The public goal approach must retain the full departure until its arrival is resolved.

The supporting pose now passes the full departure through `stood` and `posed` with `omitAtArrival`. The compiler resolves aliases, offsets and passes before deciding whether to omit the approach. A retimed ride still needs to demonstrate the seat and supporting pose throughout the requested interval.

- satisfied: false
