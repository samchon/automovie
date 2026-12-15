# Segment review

As film author, inspect each playable segment before expanding it.

## Review windows

1. Run [motion preflight](compose/refusals.md#motion-preflight), the [headless camera check](../production/checks.md#headless-camera-checks) and the [acting rhythm check](../production/checks.md#acting-rhythm-checks).
2. Inspect [diagnostic sheets and strips](../visual-debugging/SKILL.md) for the entire segment, including its first and last frames. Check entry clearance from furniture and other actors. For seating, inspect delivery framing while standing, throughout the transition and while seated.
3. Inspect the decisive passage and both sides of affected joins with bounded captures or a [draft preview](../video/rendering/preview.md#preview-the-cut). Use a timed export if playback drops frames. Keep pace pending until someone watches at intended speed.

Keep the render and captures. Record the revision, hash, scene, frame range, actor and prop entry and exit states, findings and decisions in the [acceptance record](../review/delivery-review.md#acceptance-record).

Resume from the saved render or the same registered subject. Use `pnpm run motion:take save` and `open` to recover a supported take's entry recipe and bindings.

## What to look at

Judge every actor in the [delivery camera](cameras-and-lights.md) against the beat and its study under [motion judgment](judgment.md). At intended speed, check the cues, responses and results assigned to the segment. Check direction and [continuity at joins](compose/composition.md#continuous-joins).

For a generation hint, name any required cue it leaves to generation or finishing. Keep delivery of that cue pending until it is observed in the cut.

## Review rounds

Collect visual and diagnostic findings before repairing their causes together. Inspect blocking, stance, action choice, occlusion and framing before adjusting margins. Isolate module defects in a catalog case. Recheck repaired windows and adjacent joins before rendering the full delivery.

Before handoff, watch the assembled draft continuously at 1×. For [whole-cut review](../review/delivery-review.md#video), inspect the exact cut in order under the [capture timing rules](../visual-debugging/capture.md#times) and watch at normal speed.
