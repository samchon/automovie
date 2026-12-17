---
name: checks
description: Judges every published take through its baked track and profiles scenes as real consumers.
---

# Scene checks

## Every take a visitor can request

The bake stores only each scene's first take, and a page computes the others on demand. Play every take of every playing scene in a check, or a visitor is the first to play it.

Plan a take once and let the bake and every check read that result. Run every check that reads a take even after one fails, and report each failure with its scene, take and label. Probe a variant that no published take plays in a job of its own.

### Takes no check reads

Playing a take proves only that it is admitted and that its stored form keeps its duration, entity motion and water. Its other motion is judged only by a reader registered in `sceneChecks.CHECKS`. Report a take without one as unverified, never as passed.

- Register a reader for every take of a new playing scene. A reading made only in a unit test leaves the take unverified, because the bake, the scene checks and the profile run registered readers alone.
- When a take gains a reader, remove it from `sceneCoverage.UNVERIFIED`. Never add a take to that list.

### Reduced casts

A test that prepares only some of a scene's performers or actions speaks for the scene only if another test shows that those actions move the same in the whole cast.

## What the visitor sees

Read placements from the decoded stored track, not from the performance's own claims. Take only contact windows and cue times from the performance. Stored figures exchange X and Z relative to props, so bring both into one space before measuring a contact, as `prepareContactTrack` does. Reconstruct contact from the displayed placements as the [motion verification](../../../../packages/motions/.agents/skills/verification/SKILL.md) skill describes. Check entity motion and moving surfaces after the round trip.

Give each check a negative control. A stored take that breaks its invariant, such as a vehicle that never moves or a missing water or cloth surface, must fail it.

### Between stored frames

The player interpolates between stored frames, so a limb can cross an obstacle that both frames clear. Read the track between its frames too.

Samples can find a collision but cannot prove that an interval is clear. Claim clearance over an interval only from a bound on the motion between samples, as `certifyTrackClearance` computes against fixed obstacles. Fail an interval that the bound leaves undecided.

## Scenes as profile cases

Every take of every composed scene, hidden and waiting scenes included, is a profile case named by scene and take index. Compare runs case by case at equal inputs. Classify each case by its reported status: measured, slow, refused, error, timeout or missing. A refusal, a skipped case and a removed take are never speed gains.

Profile the takes exactly as the gallery publishes them. Never add a lighter variant or remove an expensive take to improve a summary. Read coverage and slow work in the [motion profile report](../../../../.agents/skills/development/testing/running.md#ci).

## Verdicts bound to their sources

Key a stored verdict by the take's key, the digest of the check sources and the take's place in its scene. A change to any check source then reruns every stored verdict, and a source change during a run invalidates its results.
