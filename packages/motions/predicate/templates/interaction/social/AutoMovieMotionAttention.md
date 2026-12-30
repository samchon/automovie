# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.eyes

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`sharedFrame` assigns `@Attention/toward` to the moving mark. `sharedApproach` names the timing and movement inputs once across the two looks. Previously separate scatter could make the eyes aim at different points. In `AutoMovieMotionAttention.bodies.test.ts`, check the target within 0.5% of the reference sight distance and the forward direction within 0.5° of the intended cone, with head isolation checked separately. Current playback is unverified.

`internal/social/attentionParts.ts#look` names the mapped eye site and its twist and flexion through `bodyOf`. `meets` owns the arrival and finite release once. Both `Reach.look` goals use the same target reference and schedule, with `approach` and `rank` passed through. A null hold has no `end` instant. The cone constrains the forward direction only. Motions still needs the moving target, mapped joints, cut and release cases together to establish head isolation and eye rates.

Declares one `Reach.look` per eye. Both reference `arrival` and use a one-degree cone. The goal ends at the named release, stays to the staging end for a null hold or applies at arrival alone for a zero hold.

For a mark behind the head, any nonzero residual used to pass. `AutoMovieMotionAttention.bodies.test.ts` now measures each eye’s angle beyond the one-degree cone at the reported worst second. It compares a nearest result to that angle within the 0.5° staging tolerance. For an impossible result it checks the lower bound, the opposing limit and the reason. The varied eye hold in `AutoMovieMotionAttention.manner.test.ts` also checks the midpoint and one-sided rates at both ends. These changes await playback and review.

`AutoMovieMotionAttention.test.ts` reads from the declaration that both eyes aim at the target within a degree by their own joints, with `approach` and `rank`, and plays seeded arrivals of many looks in occurrence order across seeks and cuts. `AutoMovieMotionAttention.bodies.test.ts` follows a moving target and reads a told miss for a target behind the head. `AutoMovieMotionAttention.manner.test.ts` varies arrival and stay on a gimballed rig through `checkVaried` (both seeds, fresh replay, two table rows) and reads both eyes within 1.5 degrees.

Earlier CI ran 10 cases in the three cited Motions test files. 8 passed and 2 failed. The stronger target and the glance failed under `attend`. Both `eyes` body cases passed.

In an earlier run, `AutoMovieMotionAttention.bodies.test.ts` followed the moving mark through the end of staging with `lasts` set to `null`. The finite hold and varied eye-only case compared both eyes, rates and events at arrival and release. The initial check applied the cone alone. The repeat used the one-degree cone and the 0.5-degree staging error from `compileActs.ts`. In a later run, both manner cases and the three eye-only body cases passed. The same file still failed on conflicting targets under `attend` in that run.

`AutoMovieMotionAttention.bodies.test.ts` now compares one-sided rates with nearby played positions at the moving mark’s arrival and at release for a finite hold. The open hold retains its final gaze check. The Attention failures reported in earlier CI do not identify a passing run of these checks.

`faceCases.ts` makes one look follow the chosen wrist and ends another on a named moment supplied by a different act. Both targets and the externally timed release need checking with the moving mark.

In `AutoMovieMotionAttention.manner.test.ts`, the cut before `arrival` catches the eyes on their way to the target. The control still has to acquire it and hold it through `end`.

The named `sight` and `release` cues in that suite test both a single instant and a quarter-second hold. Both eyes must acquire their target while the head stays still, with a matching answer for each eye in the report. The new cue cases are unverified.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.attend

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The carrier repeats the same lead-to-chest delay, lag factor and ramp on twist and flexion. Fixed-number fields excluded the staging variation available to the lag law. Motions must share each carrier input across the two public `Trail.trail` consumers, without sharing unrelated declarations. Both axes still need independent playback.

The head formerly had a third opportunity to draw the mark. `sharedFrame` and `sharedApproach` now supply the same inputs at `arrival` and `turned`. `Reach.look` retains a moment when the named release ties either goal. Compare both eye directions and the head against their distinct cones with 0.5° angular error and target displacement within 0.5% of reference sight distance. `AutoMovieMotionAttention.bodies.test.ts` still needs the rank and carrier controls together.

`attentionParts.look` assigns the head goal to neck and head twist and flexion within 15 degrees. `comes` ties `turned` to `arrival`. A literal zero hold with delayed following keeps the eyes until `turned`, and a simultaneous glance gives all three point goals. A named release stays a reference even if it coincides with `turned`. Each `Trail.trail` follows its own head coordinate from `begin` with the authored lag, gain and ramp. An open hold leaves the three looks and both optional trails open. Motions and Kinematics still need the competing ranks, coincident cues and interrupted follow on the same revision.

Declares the eyes on `arrival`, the head after them on `turned` and, with a `carrier`, one `Trail.trail` per head axis. `follows` and every `carrier` field (`delay`, `factor`, `ramp`, `part`) are required inputs.

The lower bound on joint twist alone admitted a turn far beyond the mark. `AutoMovieMotionAttention.manner.test.ts` now compares the played head direction with the target at the turn, midway through the hold and at release, using the 15° cone and 0.5° staging tolerance. It also checks both eyes during the turn and the ordered joins and rates of all three parts. These changes await playback and review.

`AutoMovieMotionAttention.test.ts` reads from the declaration the head following the eyes, a carrier trailing both axes and when a glance ends. `AutoMovieMotionAttention.bodies.test.ts` plays "the head follows the eyes to the stronger one of two targets, and the chest trails it" and "a glance is over as soon as the head has turned", and calls `assertJoined` at `arrival`, `turned` and `end`. Both failed in earlier CI and passed a later local run (2/2). A separate CI run without the later local changes failed both. `AutoMovieMotionTrail.test.ts` reads the carrier additions.

Earlier CI ran 13 cases in the three cited Motions test files. 11 passed and 2 failed. The stronger target and the glance failed under `attend`. Both `eyes` body cases passed.

With `follows` and `lasts` both zero, the prior eye goals covered an empty interval. `AutoMovieMotionAttention.ts:111-121` now gives both eyes and the head point goals. `AutoMovieMotionAttention.test.ts:115-122` contrasts a held look and `AutoMovieMotionAttention.bodies.test.ts:52-70` requires all three answers to be `met` at the shared instant. All nine selected checks previously passed locally, including the two CI acceleration cases. Those two use positive `follows` and do not exercise this repair.

In an earlier run, the left eye missed the stronger target by 25.0723° at 0.5 s. With a single mark it missed by 11.7381° at 0.7 s, reported as 10.7381° outside the cone. After Kinematics preserved the solved ancestor's turn, a later run passed seven of eight cases, including both manner tests. The competing targets with chest lag still exceeded six acceleration limits, including head twist by 56191.53 deg/s² at 0.655642 s. In a separate run, the carrier-only control passed. Two targets without the carrier exceeded four eye acceleration limits, including right eye twist by 16098.54 deg/s² at 0.283413 s. Kinematics needs to resolve the conflicting aims after arrival and rerun both files.

Earlier CI also failed the two-target case by 10226.96°/s² of head twist and the glance by 1053.89°/s² of right eye flexion. Both accelerations need verification after the Kinematics correction.

The combined target and carrier case checks both eyes through the hold in addition to the head and chest. The isolated target and carrier variants use the same one-sided rate checks. The shared-instant glance also checks gaze against the actual target. Earlier CI still reported Attention failures.

The stronger mark was always the second declaration. A reader that always preferred the last look could therefore pass. The control in `AutoMovieMotionAttention.bodies.test.ts` changes only the first rank across the second, checks the winning eyes and head through the hold and requires a reported miss on the other mark. This comparison awaits execution and review.

`sceneCases.ts` gives the eyes 0.45 s and the following movement 0.2 s, with an open hold. The staged turn must keep the gaze on the requested place once the body catches up.

In `AutoMovieMotionAttention.manner.test.ts`, the cut falls after the eyes acquire the mark and before the head finishes following. `turned` must keep its time, and the second head must still turn toward the mark.

The named-cue case ties the head’s arrival to the eyes’ arrival through `sight`. Moving only `release` from that beat to 0.25 s later must extend all three goals together. `AutoMovieMotionAttention.test.ts` separately checks that a literal zero hold still declares point goals. The new alias and replay checks await execution.

- satisfied: false
