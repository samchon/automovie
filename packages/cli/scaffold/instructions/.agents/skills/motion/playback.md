# Playback

## Sample the shot

Record all [compiler findings](../development/sdk.md#compiler). On failure, inspect permitted views of drawable motion or partial results for diagnosis only. Leave unavailable observations unverified.

Sample actors and props at the same displayed instant through the compiled timeline, including across cuts.

Look up each cue by statement address in the compiled motion's `instants` or `events`.

Use staging-clock seconds and measure only during that statement.

Check the played outcome of each attempt. Look for events lost to truncation or editing.

## Before capture

During [verification](../development/workflow.md#rounds), run `pnpm exec automovie doctor --subject <name>` on the registered film. Leave unrun checks and omitted frames unverified.

For a missed reach, record the reported range and whether the mark is fixed.

When a long staging slows a page, prepare it under the `"use prepared"` notes of `pnpm exec automovie render --help`.

Save an exact edit instant or branch a continuation with `pnpm run motion:take`. When reopening a take, inspect warnings about changed inputs and recheck the current motion.

## Passage review

1. Seek first to a late pose. Sample the approach, arrival, hold and departure in reverse, shuffled and repeated order. Compare each result with forward playback at the same time and side.
2. Measure position and orientation at arrival. Check drift, slip and penetration throughout contact in the anchor's moving frame. Verify hold events against the carrier.
3. At every transfer, interruption and cut, compare both sides of the switch. Check world pose and speed for unintended jumps, including when a new holder is moving.
4. Watch at delivery speed. Reject a mechanically correct endpoint reached by a snap, a sliding plant, a frozen torso or an unnatural pause.

Watch the cut without overlays to confirm clear cause and reaction, and compare anticipation, effort and recovery with the studied performance. Include the lead-in and aftermath with the ensemble present.

Finish the full round before [correcting defects by cause](../visual-debugging/correction-rounds.md). If blocking caused a missed reach, correct it with the other findings.

Move a free mark within the reported range or add a step toward a fixed one. Recheck the passage and affected joins in the next full round.

## Separate cases

For a standalone motion, show entry, action and recovery in commissioned use. For a catalog case, state the scene action, inputs and interval exercised, what it demonstrates and what still requires the full shot.
