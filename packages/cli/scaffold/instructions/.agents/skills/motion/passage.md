# Stage a passage

A simple animation is enough. Declare a path, a cycle, a constraint or a base motion with a target laid on it first. Request a calculation, such as [simulation](#physical-response), only where none of these shows the picture.

## Stage the beat

<!-- @reference Production director, first programming assignment. Story planning, performance study. -->

Name the change the audience must see and its cue. In the registered shot, play one actor alone from the pre-beat pose through its consequence, with the supports and [props](../3d-modeling/archetypes.md) they touch. Add the partner next, and judge shared contacts only then.

## Choose an action

<!-- @reference Installed act declarations. AutoMovieMotionHandling.pickUp and putDown, AutoMovieMotionContact.handOver. -->

Search `@automovie/motions` in the [installed SDK](../development/sdk.md) by activity, then verb. Match each act's starting and ending grips and supports to its neighbors. If none fits, [write an action](custom-actions.md).

During a handover, something must hold the object at every instant, and two simultaneous hands need separate sites on it:

- Across a counter, begin the receiver's `AutoMovieMotionHandling.pickUp` at or after `leaves` of the giver's `putDown`, with `support` set to the placement surface and `putDown`'s `stays` ending at `pickUp`'s `lifts`.
- For a direct pass, use one `AutoMovieMotionContact.handOver` with both grips; both hold the prop from `contact` to `parts`.

## Compose the passage

<!-- @reference Production starter src/examples and its test in the CLI package. Installed staging and act declarations. AutoMovieMotionTouch, AutoMovieMotionGrappling, AutoMovieMotionPassage and AutoMovieMotionPosture. -->

`src/examples/` holds complete staged beats. Copy the nearest example with its imported helpers into its scene under [source layout](../development/source-layout.md#scenes-and-films), and delete `src/examples/` before delivery if nothing imports it.

| File | Shows |
| --- | --- |
| `greetingBeat.ts` | One person approaches another, who looks to greet her as she nods |
| `mugBeat.ts` | One person walks to a bench, drinks from a mug and puts it back |
| `livingBeat.ts` | One person waits, reads a phone, is surprised and sighs |
| `socialDuet.ts` | Two people hug, whisper and walk on hand in hand |
| `dialogueShot.ts` | Two people talk in a shot of a film |

Put every performer and prop of the passage in one staging and compile it with `compiler.staging.compile({ staging })` on the [compiler session](../development/sdk.md#compiler). Declare what happens and leave solving to the compiler:

- Name the two sites that meet, such as a palm and handle or mouth and lip, instead of a hand coordinate.
- Start each act at an instant of another act or line, such as `picks/lifts`, instead of a computed second. Start a reaction only when its performer can perceive the cue.
- Place face, gaze, posture or gesture acts alongside an act on joints it leaves free.
- Write a shared interaction as one act naming a site on each participant.
- Layer breath and unrest over acts with `AutoMovieMotionPosture.layOver`.
- State what supports each performer at every instant outside flight, starting each foothold where the previous one ends.
- Take dialogue words, phonemes and sample times from the accepted recording.
- Give each performer their own dimensions, keeping an example value only when the scene or a source supports it.

[Play and check](playback.md) the passage in the [delivery view](shot.md) before extending it.

### Findings

Compilation returns motion alongside findings. When a beat misses a target or limit, format the finding with `AutoMovieCompiler.describe(finding)` and choose a value for the scene inside any reported range. If that value misses too, [report the failure](custom-actions.md#missing-capability).

## Physical response

<!-- @reference `IAutoMovieStagingBody.simulates` in `@automovie/interface`. -->

Choose the first option that shows the response the beat needs:

1. Passive lag of a loose part, such as hair or a hem, following its body.
2. An installed act or effect.
3. A path or cycle, such as a wing beat along a path or a swaying branch.
4. A constraint, such as a hand staying on a moving rail.
5. Simulation of only the affected loose parts, listed by id in the body's `simulates`.

Play a simulated part for the entire interval its body exists.
