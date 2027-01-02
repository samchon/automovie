# Stage a passage

## Stage the beat

1. Name the visible change, its cue and the intended arrival time. Identify the moving part, target site, reference frame and required orientation. Mark the axes the performer may vary.
2. Stage one performer in the registered shot. Author the path through anticipation, approach, arrival, hold, departure and recovery as the beat requires. Shape the curves for the studied pace and follow-through. Include the supports and [props](../3d-modeling/archetypes.md) in the action.
3. Bring the moving site to the intended position and orientation at the cue. Bind plants, grips and carried objects through [attachments](../3d-modeling/rigging.md#attachments) for their full intervals. For a foot roll, name the pivot and when the planted site changes.
4. Add partners and the ensemble. During verification, play the solo case first and judge the shared movement with everyone present.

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

Declare the curves, poses, cues and attachment changes that produce the performance. Leave evaluation to the installed SDK.

Compile all performers and props in one staging with `compiler.staging.compile({ staging })` on the [compiler session](../development/sdk.md#compiler).

- Name both meeting sites. Never substitute hand coordinates. For gaze or reach, animate the performer and leave the referenced subject on its own path.
- Anchor opening acts to `start`. For dependent acts, name the `<act>/<event>` moment in another act or line. Never compute start times.
- Start a reaction only when its performer can perceive the cue.
- Place face, gaze, posture or gesture acts alongside an act on joints it leaves free.
- Write a shared interaction as one act naming a site on each participant.
- Layer breath and unrest over acts with `AutoMovieMotionPosture.layOver`.
- Name each plant and release. For a jump or throw, author the departure, arc, timing and landing in the intended frame.
- Take dialogue words, phonemes and sample times from the accepted recording.
- Give each performer their own dimensions, keeping an example value only when the scene or a source supports it.

During verification, [play and check](playback.md) the passage and its joins in the [delivery view](shot.md).

### Findings

For a missed target or limit, format the finding with `AutoMovieCompiler.describe(finding)`. Adjust only free values within reported ranges in the correction batch. If the beat still fails, [report the failure](custom-actions.md#missing-capability).

## Physical response

Show the reaction with timed motion. For a bend, bounce or recoil, place the extreme pose and shape the return. For cloth, hair or a carried accessory, attach the moving part and author its delay, swing and settling relative to the carrier.

Keep gravity, mass, volume, force, balance and collision calculations out of animation. Never use simulation to generate, repair or validate a performance, including through an imported take or saved state. If a movement cannot be expressed, [report the missing capability](custom-actions.md#missing-capability).
