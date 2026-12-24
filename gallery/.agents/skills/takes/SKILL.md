---
name: takes
description: Requests, stores, judges and profiles compiler takes.
---

# Takes

## Draw every take

Record what can be drawn and store what is wrong with it in the take's `errors`. Every player and the bake show such a take together with its findings. A scene check fails on them and still judges the drawn motion. A take is null only when its composition leaves nothing to draw.

Leave out only what cannot be read. A failed action is skipped, an unreadable object keeps its last placement, and the rest of the film plays on. Add a finding for each part left out or replaced, with the subject, the input and what is shown instead.

## Store exactly

Quantize positions and quaternion components once, while recording, and widen a track rather than clip a value. Keep `SCENE_FPS` a divisor of `FILM_FPS`, so every stored frame time is also a film frame time. After changing preparation or sampling, require `compareTakeRates` to find no mismatch.

Store each custody span with its exact closing and release seconds and the prop's frame in the carrying bone, because a grip can close or open between two stored frames. Interpolating the prop's world placement would slide it through the hand.

## Judge every take

Play every take of every playing scene in a check, including the takes the bake does not store. Run every check even after one fails. Fail a take that no check in `sceneChecks.CHECKS` judged.

- Judge the decoded stored placements. Take only contact windows and cue times from the original performance.
- Read what the take declares, such as its contacts and custody, so that a check reads every scene without a list. Report a declaration that the check cannot read as a failure.
- A test of part of a scene's cast or actions speaks for the scene only if another test shows the same motion in the whole cast.
- Give each check a negative control: a stored take that breaks its invariant must fail it.
- The player interpolates between stored frames, so a limb can cross an obstacle that both frames clear. Request the compiler's interval clearance certificate and fail an interval that it leaves undecided.

## Scenes as profile cases

Every take of every composed scene, hidden and waiting scenes included, is a profile case. Compare runs case by case at equal inputs and equal reported status under [measurement](../../../../.agents/skills/optimization/measurement.md#judge-the-change). A skipped case and a removed take are never speed gains. Profile the takes exactly as the gallery publishes them.
