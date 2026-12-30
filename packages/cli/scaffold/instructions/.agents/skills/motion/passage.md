# Stage a passage

Start with a path, cycle, constraint or base motion with an overlaid target. Honor required [simulation](#physical-response). Otherwise request further calculations only if none of these shows the required action.

## Stage the beat

1. Name the change the audience must see and its cue.
2. In the registered shot, stage one actor from the pre-beat pose through the consequence. Include the supports and [props](../3d-modeling/archetypes.md) they touch.
3. Add the partner and ensemble. During verification, play the solo case first and judge shared contacts with all participants present.

## Choose an action

Search `@automovie/motions` in the [installed SDK](../development/sdk.md) by activity, then verb. Match each act's starting and ending grips and supports to its neighbors. If no combination fits, [write an action](custom-actions.md).

Keep the object supported throughout a handover. Give simultaneous grips separate sites.

- Across a counter, start the receiver's `AutoMovieMotionHandling.pickUp` at or after the giver's `putDown` reaches `leaves`. Set `support` to the placement surface. End `putDown`'s `stays` at `pickUp`'s `lifts`.
- For a direct pass, use one `AutoMovieMotionContact.handOver` with both grips. Keep both grips on the prop from `contact` to `parts`.

## Compose the passage

Copy the closest available starter beat from `src/examples/` and its imported helpers into the [scene](../development/source-layout.md#scenes-and-films). Remove the examples before delivery only if the user authorized removal and nothing imports them. Preserve any local additions or edits.

| Choose | To stage |
| --- | --- |
| `greetingBeat.ts` | An approach, a look and a nod |
| `mugBeat.ts` | Walking to a bench, drinking and returning a mug |
| `livingBeat.ts` | Waiting, reading a phone, reacting and sighing |
| `socialDuet.ts` | Hugging, whispering and walking hand in hand |
| `dialogueShot.ts` | A two-person conversation in a film shot |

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

During verification, [play and check](playback.md) the passage and its joins in the [delivery view](shot.md).

### Findings

For a missed target or limit, format the finding with `AutoMovieCompiler.describe(finding)`. [Route each failure by cause](../production/reorganization.md#repair-owners). Adjust only free values within reported ranges in the correction batch.

## Physical response

Unless the commission requires simulation, choose the first option that shows the required response.

1. Passive lag of a loose part, such as hair or a hem, following its body.
2. An installed act or effect.
3. A path or cycle, such as a wing beat along a path or a swaying branch.
4. A constraint, such as a hand staying on a moving rail.
5. Simulation of only the affected loose parts, listed by id in the body's `simulates`.

Limit simulation to affected parts and intervals. Play each simulated part throughout its body's lifetime.
