# Everyday exercise vocabulary, round 1

Owner: `motion-everyday`. Branch `campaign/performance`. Updated 2026-12-10 01:00.

## Scope of the round

| Issue | Delivered | Public entry | Commit |
| --- | --- | --- | --- |
| #4885, #4924, #4925 | `lunge`, `highKnees`, `jumpingJack` exercise kinds | `AutoMovieMotionHumanWorkout.exercise` | 41e2a7a740 |
| #4927 (landed, closes at merge) | push-up variants `wide`, `pike`, `incline`, `decline` | `AutoMovieMotionHumanMat.pushUp` (`variant`, `on`) | 41e2a7a740 |
| #4928 (part) | straight-arm side plank | `AutoMovieMotionHumanMat.sidePlank` | 41e2a7a740 |
| #4875 | touch stroke lift, travel and unauthored hold drawn per performer | `AutoMovieMotionHumanTouch.touch` | e9fa230e63 |
| — | a foot support that opens and closes at one instant is dropped | `exercise` | e9fa230e63 |
| — | high knees end with one concentric span on both feet (`settle`) | `exercise` | b66d65e671 |
| #4885, #4923 | `sway` planted dance figure, required `excursion` | `AutoMovieMotionHumanWorkout.dance` | c95d4d5ba4 (template), 2375bc8284 (gallery lift) |
| #4994 (part) | brace, exchange and craft suites held to their current contracts | `brace`, `offer`/`receive`, tip-traced crafts | 51f9424487 |
| #4994 (part), #4927 | straight plank (both feet set down from the palms), push-up and plank tests unskipped; decline via a floor plank, feet lifted onto `on` at the toes; flat hook soles | `AutoMovieMotionHumanMat` | b1e417c0d2 |
| #4994 (part) | akimbo palm laid on the hip region, fingers turned down from the crest by a per-performer draw (`rest.hip.drop`, 11 to 39 degrees); the akimbo-to-wave test unskipped | `AutoMovieMotionHumanEveryday.rest` (`hip`) | 601675d3c9 |

Gallery: tests-ci re-authored the push-up ladder and core class to the public calls and bound `sidePlank` in 5d8a0f2dc8. The sway lift (2375bc8284) binds `sway` to `dance` with `kind: "sway"`, lifts `sway: 4923` and the dance-circle and night-out marks, and gives night-out's call a 60 bpm, four-beat, 6 cm excursion.

## Design facts

- Exercise kinds are rows of keyed postures and foot supports on `Base.support`, repeated by `Phases.repeat` (`internal/workout-planning/standing-exercise/`). Each row owns its default tempo and top pause (`STANDING_EXERCISE_TEMPI`).
- Footprints off the entry place come from `Foot.pattern`; pattern `+x` is the anatomical left for both feet, so outward is negative for a right lead.
- High knees alternate by mirroring the keys of even repetitions (`exerciseKeyMirror`), selected by the cue names `Phases.repeat` gives them.
- Jumping-jack flights carry no foot support, and `Base.support` refuses any interval no contact bears ("no support bears from 0 s"); `Base.footwork` refuses overlapping swings. No primitive plays an in-place two-foot hop, so the jack refuses until motion-core adds declared flights (dossier request).
- Mat variants are rows over `Terrain.support`. `incline` and `decline` are mat families whose entry and exit go through standing, with the palms or the toes laid on the action's `on` surface.
- The side plank turns the stance +90° (right hand) or -90° (left hand): +yaw turns toward the anatomical left, and `LIE_DOWN_POSES.lateralRight` rolls +88 onto the right side.
- Touch variation: `drawn()` reads a skill range per kind and measure (`touch.<kind>.lift|travel|hold`) with the kind's value as the nominal at every skill and scatter 0.25 (novice) to 0.10 (elite), provisional.
- Sway: `Base.footwork` `weight` keys on each beat, share = excursion / half the ankle-to-ankle span, alternating from `side`, centred at `end`.
- The dance dispatch is an exhaustive `switch` on `kind`: an `===` test cannot drop a union member whose discriminant is itself a multi-literal union, and the lint plugin requires exhaustive switches.

## Verified

Local targeted runs, 2026-12-09 23:33 to 2026-12-10 00:10:

- Pass: Workout (figures, planted bounce and sway, standing, floor, rings), standing exercise squat cases, touch `act` variation, StandingTransitions historical brace, Exchange (offer, receive, shake), Tasks work craft, gallery `MotionInventory.test.ts` and `SceneStatus.test.ts`.
- Fail, mine: standing exercise kinds (the jumping jack's flight refuses).
- Mat, fixed in b1e417c0d2: the plank's feet lay 0.25 m short (hands at z 0.286, shoulders at 0.576, ankles at -0.69: arms slanted back, elbows 21.7°, hips 88 mm above the line), because the second step kept the first foot where the tucked leg's hips had let it reach. With both feet set down in the plank stance, the push-up, plank, variants and side plank pass. The decline's foot set straight from the crouch onto a bench 1.2 m behind missed by 260 mm; from the floor plank a bench 1.1 m behind still missed by 100 mm, and 1.0 m passes.
- Fail, #4994 skips kept: the supine rows. The hook's 0° ankles pointed the toes 45° up, and the lying stance refused the foot 13.3 mm off; with the ankles plantarflexed by the shank's 45° lean that refusal is gone, but the lying key keeps the trunk curled (spine 58.8°, chest 40°, shoulders 0.49 m) though the upper back is declared bearing: routed to motion-core.

- Akimbo, fixed in 601675d3c9 (run 00:35 to 00:52): raised off the hip region by a measured offset, the hand started the next wave with the hips 19.4 mm inside it. Laid on the region and unturned, the average man's thumb base still sat 10.6 mm in the pelvis over the whole hold (tangle limit 10 mm). Swept turns about the region's normal: fingers down 10 to 45 degrees clean on both fixture bodies, 60 degrees sinks the heel of the hand 12 mm, fingers up 25 degrees sinks the thumb 35 to 41 mm. The draw's envelope is 11 to 39 degrees; three seeds per body read clean verdicts, and the wave starts from the rest on both bodies.

CI test-run 48320309972 (cc8845585a) agrees on the above, plus ExchangeShake's pump range 0.025 m against the asserted 0.025+: cause in motion-core's `prepareStrokeRead.ts:305`, a one-sided meeting stroke (dossier request), and the Touch shoulder pat's forearm 46.9 mm inside a spine collider at 2.242 s (open).

## Visual verification state

| Subject | Instrument | State |
| --- | --- | --- |
| exercise lunge, highKnees, jumpingJack | `node:capture --case exercise` (existing cases with verdicts) | not captured; asked to join the campaign capture batch (dossier, motion-visual) |
| Mat variants, side plank | `node:capture --case mat --verdicts`, motion-visual, 00:34 to 00:39, cases in e206370044 | every set fails foot slip: the right foot drifts 45.8 to 60.1 mm inside a declared `plant` window (pushUp 7.54 s, pike and decline 9.54 s, incline 2.00 s, side plank 7.58 s). Cause read from the plan: during a step the planner lets the bearing hand lift 40 mm and the bearing foot move 13 mm while the stepping foot covers 0.65 m in 0.2 s (`Terrain.support`, request to motion-core). Mine and open: the plank's second step lifts both feet at once (`FEET_DOWN`), a hop |
| dance bounce, sway, stepTouch, boxStep | `node:capture --case dance --verdicts`, same run | pass: slip at most 0.4 mm, beats in frame |

## Risks to check first in the capture

- Lunge: the lead footprint's `ball` bearing point may leave the lead heel raised; the trailing knee should come within 15 cm of the floor.
- Decline: the toes laid on a surface behind the body depend on how `Terrain.support` places an `on` contact behind the heading.
- Side plank: feet bear on their balls by the planner's rule, which may twist the ankles in a rolled body.
- Touch: a novice's rub travels up to 1.5 times the kind's nominal; check that a rub on the performer's own forearm still stays on the region.
