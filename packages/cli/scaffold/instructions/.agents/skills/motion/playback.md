# Playback

## Sample the shot

<!-- @reference `IAutoMovieStagedMotion` in `@automovie/interface`. Installed playback readers. -->

Inspect compiler warnings and resolve errors before reading playback. Sample actors and props at the same displayed instant through the compiled timeline, including across cuts.

Read each cue second from the compiled motion's `instants` or `events` by statement address, and measure only while that statement lasts. That second is on the staging clock. A cut-short action lacks later events, an edit can omit an event, and an attempt does not witness success.

## Before capture

<!-- @reference CLI doctor command and production src/subjects.ts. The notes of `automovie render --help` on the directive "use prepared", and the forms of `automovie motion-take`. -->

Run `pnpm exec automovie doctor --subject <name>` on the registered film. Unrun checks and omitted frames prove nothing. For a missed reach, use the reported range to move a free mark or add a step toward a fixed one, then recheck affected joins.

When a long staging slows a page, prepare it under the `"use prepared"` notes of `pnpm exec automovie render --help`. Save an exact edit instant or branch a continuation with `pnpm run motion:take`; a take opens only while its source and packages match what saved it.

## Passage review

<!-- @reference Installed playback and contact readers. Production motion audit. -->

Seek to the outcome first, scrub back through contact, then replay at delivery speed and compare identical instants after seeking. Check support slip, grip drift, penetration throughout contact and hold events against the carrier.

Watch the cut without overlays to confirm clear cause and reaction, and compare anticipation, effort and recovery with the studied performance. Fix defects in [correction rounds](../visual-debugging/correction-rounds.md), and recheck lead-in and aftermath after adding the ensemble.

## Separate cases

<!-- @reference Production director and standalone asset route. -->

For a standalone motion, show entry, action and recovery in commissioned use. For a catalog case, state the scene action, inputs and interval exercised, what it demonstrates and what still requires the full shot.
