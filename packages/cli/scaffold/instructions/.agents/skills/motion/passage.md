# Stage a passage

Start with a path, cycle, constraint or base motion with an overlaid target. Request further calculations such as [simulation](#physical-response) only if none shows the required action.

## Stage the beat

<!-- @reference Production director, first programming assignment. Story planning, performance study. -->

1. Name the change the audience must see and its cue.
2. In the registered shot, play one actor alone from the pre-beat pose through the consequence. Include the supports and [props](../3d-modeling/archetypes.md) they touch.
3. Add the partner before judging shared contacts.

## Choose an action

<!-- @reference Installed act declarations. AutoMovieMotionHandling.pickUp and putDown, AutoMovieMotionContact.handOver. -->

Search `@automovie/motions` in the [installed SDK](../development/sdk.md) by activity, then verb. Match each act's starting and ending grips and supports to its neighbors. If no combination fits, [write an action](custom-actions.md).

Keep the object supported throughout a handover. Give simultaneous grips separate sites.

- Across a counter, start the receiver's `AutoMovieMotionHandling.pickUp` at or after the giver's `putDown` reaches `leaves`. Set `support` to the placement surface. End `putDown`'s `stays` at `pickUp`'s `lifts`.
- For a direct pass, use one `AutoMovieMotionContact.handOver` with both grips. Both hold the prop from `contact` to `parts`.

## Compose the passage

<!-- @reference Production starter src/examples and its test in the CLI package. Installed staging and act declarations. AutoMovieMotionTouch, AutoMovieMotionGrappling, AutoMovieMotionPassage and AutoMovieMotionPosture. -->

Copy the closest staged beat from `src/examples/` and its imported helpers into the [scene](../development/source-layout.md#scenes-and-films). Delete `src/examples/` before delivery if nothing imports it.

| File | Shows |
| --- | --- |
| `greetingBeat.ts` | One person approaches another, who looks to greet her as she nods |
| `mugBeat.ts` | One person walks to a bench, drinks from a mug and puts it back |
| `livingBeat.ts` | One person waits, reads a phone, is surprised and sighs |
| `socialDuet.ts` | Two people hug, whisper and walk on hand in hand |
| `dialogueShot.ts` | Two people talk in a film shot |

Declare the action and let the compiler solve it. Compile all performers and props in one staging with `compiler.staging.compile({ staging })` on the [compiler session](../development/sdk.md#compiler).

- Name both meeting sites, such as palm and handle or mouth and lip. Never substitute hand coordinates.
- Anchor opening acts to `start`. For dependent acts, name the moment in another act or line, such as `picks/lifts`. Never compute start times.
- Start a reaction only when its performer can perceive the cue.
- Place face, gaze, posture or gesture acts alongside an act on joints it leaves free.
- Write a shared interaction as one act naming a site on each participant.
- Layer breath and unrest over acts with `AutoMovieMotionPosture.layOver`.
- State what supports each performer at every instant outside flight, starting each foothold where the previous one ends.
- Take dialogue words, phonemes and sample times from the accepted recording.
- Give each performer their own dimensions, keeping an example value only when the scene or a source supports it.

[Play and check](playback.md) the passage in the [delivery view](shot.md) before extending it.

### Findings

<!-- @reference AutoMovieCompiler.describe and production motion preflight. -->

For a missed target or limit, format the finding with `AutoMovieCompiler.describe(finding)`. Adjust only free values within reported ranges. If the beat still fails, [report the failure](custom-actions.md#missing-capability).

## Physical response

<!-- @reference `IAutoMovieStagingBody.simulates` in `@automovie/interface`. -->

Choose the first option that shows the required response.

1. Passive lag of a loose part, such as hair or a hem, following its body.
2. An installed act or effect.
3. A path or cycle, such as a wing beat along a path or a swaying branch.
4. A constraint, such as a hand staying on a moving rail.
5. Simulation of only the affected loose parts, listed by id in the body's `simulates`.

Play a simulated part for the entire interval its body exists.
