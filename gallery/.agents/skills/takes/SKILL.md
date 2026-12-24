---
name: takes
description: Requests, stores, judges and profiles compiler takes.
---

# Takes

## Draw every take

Store what is wrong with a take in its `errors`, and show the take with them in every player. A scene check fails on them and still judges the drawn motion. A take is null only when its composition leaves nothing to draw.

Leave out only what cannot be read: skip a failed action, keep an unreadable object at its last placement and play the rest. Add a finding for each part left out or replaced, with the subject, the input and what is shown instead.

## Store exactly

- Quantize positions and quaternion components once, while recording, and widen a track rather than clip a value.
- Keep `SCENE_FPS` a divisor of `FILM_FPS`, so that every stored frame time is also a film frame time. After changing preparation or sampling, require `compareTakeRates` to find no mismatch.
- Store each custody span with its exact closing and release seconds and the prop's frame in the carrying bone. A grip can close between two stored frames, and interpolating the prop's world placement would slide it through the hand.

## Judge every take

Play every take of every playing scene in a check, also those the bake does not store. Run every check even after one fails. Fail a take that no check in `sceneChecks.CHECKS` judged.

- Judge the decoded stored placements. Take only contact windows and cue times from the original performance.
- Read what the take declares, such as its contacts and custody, so that one check reads every scene. Never write a check for one scene or subject. Report a declaration that the check cannot read as a failure.
- Give each check a negative control: a stored take that breaks its invariant must fail it.
- A test of part of a scene's cast or actions speaks for the scene only if another test shows the same motion in the whole cast.
- A limb can cross an obstacle that two stored frames both clear. Request the compiler's interval clearance certificate, and fail an interval that it leaves undecided.

## Scenes as profile cases

Every take of every composed scene, hidden and waiting scenes included, is a profile case, profiled exactly as the gallery publishes it. Compare runs case by case at equal inputs and equal reported status under [measurement](../../../../.agents/skills/optimization/measurement.md#judge-the-change). A skipped case or removed take is never a speed gain.
