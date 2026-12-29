# Playback

## Sample the shot

<!-- @reference `IAutoMovieStagedMotion` in `@automovie/interface`. Installed playback readers. -->

Inspect compiler warnings and resolve errors before reading playback. Sample actors and props at the same displayed instant through the compiled timeline, including across cuts.

Look up each cue by statement address in the compiled motion's `instants` or `events`. Use staging-clock seconds and measure only during that statement.

An attempt alone never proves success. Check its played outcome. Truncation removes later events and an edit can omit an event.

## Before capture

<!-- @reference CLI doctor command and production src/subjects.ts. The notes of `automovie render --help` on the directive "use prepared", and the forms of `automovie motion-take`. -->

Run `pnpm exec automovie doctor --subject <name>` on the registered film. Leave unrun checks and omitted frames unverified.

For a missed reach, use the reported range to move a free mark or add a step toward a fixed one. Recheck affected joins.

When a long staging slows a page, prepare it under the `"use prepared"` notes of `pnpm exec automovie render --help`.

Save an exact edit instant or branch a continuation with `pnpm run motion:take`. When reopening a take, inspect warnings about changed inputs and recheck the current motion.

## Passage review

<!-- @reference Installed playback and contact readers. Production motion audit. -->

1. Seek to the outcome and scrub back through contact.
2. Replay at delivery speed and compare identical instants after seeking.
3. Check for support slip, grip drift and penetration throughout contact. Verify hold events against the carrier.

Watch the cut without overlays to confirm clear cause and reaction, and compare anticipation, effort and recovery with the studied performance. Fix defects in [correction rounds](../visual-debugging/correction-rounds.md), and recheck lead-in and aftermath after adding the ensemble.

## Separate cases

<!-- @reference Production director and standalone asset route. -->

For a standalone motion, show entry, action and recovery in commissioned use. For a catalog case, state the scene action, inputs and interval exercised, what it demonstrates and what still requires the full shot.
