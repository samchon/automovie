---
name: takes
description: Requests, stores, judges and profiles compiler takes.
---

# Takes

## Store and draw

Store the curves of the compiled motion, never sampled frames, together with the verdict and its findings. Every player draws the take and shows its findings, also when it failed.

## Judge every take

One rule reads the report of the compiled staging and returns `passed`, `failed` or `unverified`. A demand that nothing tested leaves the take `unverified`, which is not a pass. Never write a check for one scene or subject. A scene that demands more, such as a clearance from an obstacle in view, states it as a condition of its staging.

- Judge every take of every playing scene, also those the bake does not store, and go on after one fails.
- Give the rule a negative control: a staging whose stated demand is broken must fail.
- A test of part of a scene's cast or actions speaks for the scene only if another test shows the same motion in the whole cast.

## Scenes as profile cases

Every take of every composed scene, hidden and waiting scenes included, is a profile case. Compare runs case by case at equal inputs and equal reported status under [measurement](../../../../.agents/skills/optimization/measurement.md#judge-the-change).
