# Playback

## Sample the shot

<!-- @reference Installed performance, occurrence and playback readers. -->

Submit staging changes to the compiler. Inspect warnings and resolve errors before using the published readers. Read the actor and prop at the same displayed instant through the compiled timeline, including when seeking across a cut.

Resolve a cue through the SDK from the action's anchor and an event the action publishes. Check success and locate that occurrence in the performer's played segments. Measure only inside its played span. A cut can remove the event. An attempted segment cannot witness success.

## Before capture

<!-- @reference CLI doctor command and production src/subjects.ts. -->

Run `pnpm exec automovie doctor --subject <name>` on the registered film. It inspects the first and last frame and each frame that shows an action's event, a cue, a named instant or the beginning or end of a shot. When there are more than 200, it takes 200 spread evenly and prints how many it left out. Add `--time <s>`, repeated for several seconds, or `--every <s>` to inspect others. Read the checks it lists as not run, because they prove nothing. `pnpm exec automovie check --preflight` is another name of this command. For a refused reach, use the reported range to move a free mark or add a step toward a fixed one. Recheck the affected joins.

The doctor also prints how long each preparation took. Add `--budget-ms <ms>` to mark those above a limit you choose.

### Slow motion

<!-- @reference The notes of `automovie render --help` on the directive "use prepared". -->

When a page is slow because it computes a long performance, put that performance in a module of its own that begins with the directive `"use prepared"`. The host then computes it before the page loads. Follow the notes of `pnpm exec automovie render --help` for what the module exports and how the page reads it.

### Kept takes

<!-- @reference The forms of `automovie motion-take` and the `--world` and `--world-root` options of `automovie capture`. -->

To reopen one second of the edit exactly, or to try another continuation from it, save it as a take with `pnpm run motion:take save <source-module> <new-artifact> <output-seconds>`. The source module default-exports the function that builds the take. A take opens only while its source and packages are the saved ones, so save a new one after a change. `branch` starts an editable continuation. `open` prints where each subject, each prop in flight and the camera stand at the saved second. A prop that is held or at rest is not listed.

To compare where a root stands across captures, seal it with `--world-root <role>=<path>`. Captures compare only when they share a frame. The production's package names the frame, so add `--world <name>` when one production uses two places, two productions share a place or the package has no name.

## Passage review

<!-- @reference Installed playback and contact readers. Production acting rhythm checks. -->

Seek to the outcome first. Scrub back through contact and replay at delivery speed. Compare the same instant after each seek. Check slip at each support, grip drift and penetration throughout contact. Compare each object's hold events with the holder carrying it.

Watch the cut without overlays. Check that the viewer can tell what caused the change and who reacted. Compare anticipation, effort and recovery with the studied performance. Recheck the lead-in and aftermath after adding the ensemble.

## Separate cases

<!-- @reference Production director and standalone asset route. -->

For a standalone motion, show entry, action and recovery in its commissioned use. For a catalog case, identify the scene action, inputs and interval it exercises. Record what the case demonstrates and what still needs the full shot.
