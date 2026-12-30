# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.closes

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The public closing primitive can carry variable delays and clearances. `grip.closes` still restricted them to fixed numbers. Both segments of each digit must share its delay, all selected segments must share the declared spread and a prescribed closed pose must continue to omit the touch goals. Current playback has not established all three controls.

The exercise consumer bypassed this public declaration. Its loaded hands need the cupped grasp from `closes`, with the supplied depth and spread. Independent digit contact and release remain unverified.

`AutoMovieMotionGrip.ball.test.ts` consumes the returned `IGrasp` through `Closing.close`. The compiler owns segment contact and the per-digit offsets. Check each tip in the ball frame within 0.5% of its reference diameter, each stated joint turn within 0.5° and unchanged segment sizes within 0.5% of their reference lengths. The requested depth, spread and release times apply independently. This revision has no confirmed playback result.

`internal/handling/grip.ts#closes` selects opening digits independently of the closing set and reuses those opening bends for parting. A named closed shape emits `stands` and no contact members. Otherwise each digit contributes two members with its own delay, solid and mapped coordinates. Thumb opposition or a declared spread adds base abduction. `Closing.close` owns the geometric stop. Motions still needs the same grasp across hand sizes with gap, penetration and parting rates measured in the consuming action.

The caller supplies the digit list, opening shape and scope, opposition, delay per digit, depth, spread and parting. `AutoMovieMotionGrip.CUPPED` declares simultaneous closing from a cup. In `internal/handling/grip.ts`, `selected` projects each shape onto the named digits in order. A whole-hand opening names all five digits. Only the closing digits contribute contact members or a closed pose. `parts` reuses the opening bends. No body is sampled.

`AutoMovieMotionGrip.test.ts` checks both hands, the options and "a manner changes when one grip closes and keeps the selected finger shape on both hands". `AutoMovieMotionGrip.ball.test.ts` plays `closes` on balls, and `internal/handling/grip.bar.test.ts` plays the hand shapes on bars.

In an earlier run, the local case passed the batch, repeat, gap, joint range and pose reuse checks. Only the final comparison at `AutoMovieMotionGrip.ball.test.ts:359-361` failed. Extending the horizon from 1.5 s to 1.6 s gave different left reads of `bodies[0].values[3]` at 1.5 s (7.218952249436756e-10 and 7.218952362137191e-10). The same difference occurred on a fresh compilation at 1.6 s. Rounding left the incoming coordinate 3.59e-16° from the solved hold, so a change in hold duration produced a different curve.

`layApproaches` now applies its cubic rounding check to an exactly repeated solved coordinate at rest. In earlier local checks, the regression failed first and then passed. All four hand scale and radius combinations then passed with exact read comparisons. All 24 selected approach and stop checks passed, including a distinct target only 2⁻⁴⁸° away that must still move.

Earlier CI ran 36 cases in the three cited Motions test files. 35 passed and 1 failed. The case with hand scale 1.1 and ball radius 0.0398 m failed an exact read comparison. The two values were 1.7602206794879778e-9 and 1.760220738471717e-9. The test compares batch and single reads, repeated reads and the extended horizon (`AutoMovieMotionGrip.ball.test.ts:293-299,361`). The difference alone does not establish penetration. That result predates the correction to repeated holds.

In an earlier run, the left and right selected-grip cases failed before the repair. A flat opening on the thumb and middle finger also prescribed bends for the other three fingers. After making the scope explicit, all 14 cases of `AutoMovieMotionGrip.test.ts` passed. They distinguish the same flat shape on two digits and the whole hand, verify the release bends and play independent closing times. The selective set-down cases use a selected opening. The mug example takes the cupped preset with three digits. In a later run, the scale 1.1, radius 0.0398 m case passed through the public builder, including the exact comparison after extending the hold. Motions still needs a passing full run including the ball and bar suites and verification of those callers.

The geometry control for both radii of the large hand is now in `internal/test/staging/gripHand.test.ts`. The tangent bounds and moving spheres are in `checkGripGap.test.ts` there. The ball playback still passes `closes` to `Closing.close` and compares the played thumb gaps with the independent pad calculation, including the exact replay and extended hold controls.

The grip cases compare the opening angles and spread with an independent hand chart. A renamed hand switches from a contact grip to a ring. Both fingers open, only the middle finger receives closing angles and the index stays available for contact. The varied index grip checks the tip joins at opening and closure. `internal/handling/gripShape.test.ts` owns the catalogue comparisons. `executable/cases/staged/graspOf.test.ts` checks the fitted bar sizes and both out-of-range transitions. These changes have no run yet.

The held fist alone could not show a release of the wrong finger. The finite grip control in `AutoMovieMotionGrip.test.ts` plays the selected index through reopening while a separate posture keeps the middle finger bent. Changing the time allowed to reopen must move the departure from the fist without moving the end. Playback and review remain pending.

The two `parts.begins` durations now check each index bend from both sides of the last closed pose and the named release. The middle joint must remain at 30° on both sides. The selection yielded no case result and predates the added side checks.

In `AutoMovieMotionGrip.test.ts`, the consuming `Closing.close` now takes a cut halfway from `open` to `closed`. The moving right index is compared with the uncut grip while the left index must still close without bending the middle finger.

- satisfied: false
