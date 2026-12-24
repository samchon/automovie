---
name: checks
description: Judges every published take through its baked track and profiles scenes as real consumers.
---

# Scene checks

## Every take a visitor can request

Play every take of every playing scene in a check, including the takes the bake does not store.

Request one compiled take for the bake and all its checks. Run every check even after one fails, and report each failure with its scene, take and label. Probe a variant that no published take plays in a job of its own.

A take that no check registered in `sceneChecks.CHECKS` judged fails.

- Read what the take declares, such as its contacts and custody, so that a check reads every scene without a list. Return how many declarations it judged.
- Register a check of one scene for every take of it. A reading made only in a unit test leaves the take unverified, because the bake, the scene checks and the profile run registered checks alone.
- Report a declaration that the check cannot read as a failure.

A test that prepares only some of a scene's performers or actions speaks for the scene only if another test shows that those actions move the same in the whole cast.

## What the visitor sees

Request verification from the [compiler](../../../../.agents/skills/project/SKILL.md#compiler-ownership) against the decoded stored placements. Take only contact windows and cue times from the original performance. Give the verifier both coordinate conventions because stored figures exchange X and Z relative to props. Require contact evidence from displayed placements and check entity motion and moving surfaces after the round trip.

Give each check a negative control. A stored take that breaks its invariant, such as a vehicle that never moves or a missing water or cloth surface, must fail it.

The player interpolates between stored frames, so a limb can cross an obstacle that both frames clear. Request the compiler's interval clearance certificate for the decoded track against fixed obstacles. Fail an interval that the certificate leaves undecided.

## Scenes as profile cases

Every take of every composed scene, hidden and waiting scenes included, is a profile case named by scene and take index. Compare runs case by case at equal inputs and equal reported status under [measurement](../../../../.agents/skills/optimization/measurement.md#judge-the-change). A skipped case and a removed take are never speed gains.

Profile the takes exactly as the gallery publishes them. Never add a lighter variant to improve a summary.
