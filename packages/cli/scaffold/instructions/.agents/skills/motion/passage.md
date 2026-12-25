# Stage a passage

A simple animation is enough. First declare a path, a cycle, a constraint or a base motion with the target laid on it. Ask for a calculation, such as a [simulation](#physical-response), only where none of these can show the picture.

## Stage the beat

<!-- @reference Production director, first programming assignment. Story planning, performance study. -->

Name the change the audience must see and the cue that makes it happen. In the registered shot, play one actor alone first, from the pose before the beat through its consequence, with the support and [props](../3d-modeling/archetypes.md) they touch. Then add the partner, and only then judge a shared contact.

## Choose an action

<!-- @reference Installed act declarations. AutoMovieMotionHandling.pickUp and putDown, AutoMovieMotionContact.handOver. -->

Search the [installed declarations](../development/sdk.md) of `@automovie/motions` by activity, then by verb. The grip and support an act starts and ends with must fit the acts beside it. If none fits, [write an action](custom-actions.md).

Through a handover, something must hold the object at every moment. Two hands that hold it at once need separate places on it. Between two people, use one of these:

- Across a counter, begin the receiver's `AutoMovieMotionHandling.pickUp` at or after `leaves` of the giver's `putDown`. Its `support` is the place where the giver put the prop, and `stays` of the `putDown` ends at `lifts` of the `pickUp`.
- For a direct pass, use one `AutoMovieMotionContact.handOver` with both grips. Both hold the prop from `contact` to `parts`.

## Compose the passage

<!-- @reference Production starter src/examples and its test in the CLI package. Installed staging and act declarations. AutoMovieMotionTouch, AutoMovieMotionGrappling, AutoMovieMotionPassage and AutoMovieMotionPosture. -->

`src/examples/` holds complete beats, each a staging: the people and things, and the acts between them. Copy the nearest one, with the helpers it imports, into its scene under the [source layout](../development/source-layout.md#scenes-and-films). Delete the folder before delivery if nothing imports it.

| File | Shows |
| --- | --- |
| `mugBeat.ts` | One person walks to a bench, drinks from a mug and puts it back |
| `livingBeat.ts` | One person waits, reads a phone, is surprised and sighs |
| `socialDuet.ts` | Two people hug, whisper and walk on hand in hand |
| `dialogueShot.ts` | Two people talk in a shot of a film |

Put every performer and prop of the passage in one staging, and compile it with `compiler.staging.compile({ staging })` of the [compiler session](../development/sdk.md#compiler). State what happens and leave the rest to the compiler:

- Name the two places that meet, such as a palm and a handle or a mouth and a lip, instead of a position of the hand.
- Begin an act at a moment of another act or line, such as `picks/lifts`, instead of a computed second. A reaction begins when its performer can perceive the change.
- Put a face, a look, a posture or a gesture beside an act as an act of its own, on joints that act leaves free.
- Write what several people do together as one act that names a place on each of them.
- Lay breath and unrest over the acts with `AutoMovieMotionPosture.layOver`.
- State what bears each person at every moment except in flight. Let the next footholds begin where the last ones end.
- Take the words, sounds and times of a line from its accepted recording.
- Give each person their own measures. Keep a value of the example only when the scene or a source supports it.

[Play and check](playback.md) the passage in the [delivery view](shot.md) before extending it.

### Findings

A compilation returns its motion beside its findings. When a beat misses its target or limit, write the finding out with `AutoMovieCompiler.describe(finding)` and choose a value for the scene, inside the reported range if there is one. If that value misses too, [report the failure](custom-actions.md#missing-capability).

## Physical response

<!-- @reference `IAutoMovieStagingBody.simulates` in `@automovie/interface`. -->

Take the first of these that shows the response the beat needs:

1. the lag with which a loose part, such as hair or a hem, follows its body by itself
2. an installed act or effect
3. a path or a cycle, such as a wing beat along a path or a swaying branch
4. a constraint, such as a hand that stays on a moving rail
5. a simulation of only the affected loose parts, by their ids in `simulates` of their body

Play a simulated part through the whole time its body exists.
