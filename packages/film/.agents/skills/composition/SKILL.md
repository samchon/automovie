---
name: composition
description: Preserves the intended action, optics, sound, take admission and delivery plan across edits.
---

# Film composition

Judge a shot by what the audience can see and hear at the intended moment. Keep the staged event identifiable when a shot changes its framing, source interval, audio mix or delivery rate.

Compile every film as near to the request as possible, and report each unsupported feature, clipped range, incompatible duration or missed requirement as a typed finding beside it. Never trim silently or substitute a uniform grid.

Reuse a shot after an edit under [incremental queries](../../../../compiler/.agents/skills/incremental/SKILL.md).

## View and visibility

Identify the feature that carries the action. A face inside the frame gives no assurance that the audience sees the object passed between two hands.

Judge framing, pinhole projection, crop and attention at each subject's depth with the intended lens, sensor and image bounds. Distinguish a projected fit from clipping, obstruction, near-plane intrusion and camera clearance. An object outside the cast selection can still block the view.

Check lighting, build-up visibility and required framing throughout the camera move, with visibility checked over each interval under [accuracy](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval). When no permitted camera position satisfies the shot, take the nearest one and report the requirement as missed, without relaxing it.

## Time and continuity

Distinguish local seconds in the source action, film seconds in the edit and the output frame index with its rational presentation time. Compute frame clocks in exact rational arithmetic and round to display seconds last.

At a cut, identify which side owns each event and which sound or movement continues across it. A cut removes the unplayed effects of an action. Preserve intentional delays between a visible cause and its audible effect. Map audio starts and phoneme boundaries from their source rates without adding undocumented latency. When the delivery rate changes, keep each event time within the declared sampling tolerance.

Compare an isolated shot with the same interval in context, including the incoming state and the sound tails that reach into it.

Replay a saved take as saved only when its bytes, anchor and replay inputs match the original. Otherwise compile it from today's inputs and name each change.
