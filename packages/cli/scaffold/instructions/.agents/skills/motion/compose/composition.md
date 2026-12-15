# Composing a performance

## Choosing movement

Read the performer's intent, skill, circumstances and style in the beat and subject record. Take visible cues, posture, timing, weight transfers and reactions from the [performance study](../../story/planning/research.md#performance-study).

### Selecting an implementation

<!-- @reference `AutoMovieMotionHumanChainCore.play` and `AutoMovieMotionHumanPerformance.prepare` in `@automovie/motions`. -->

Search [installed declarations](../../development/sdk.md) for named exports of `@automovie/motions`. Compare entry posture, support, targets, contacts, timing, events and legal cuts. Use a matching template before composing from poses.

| What the beat needs | Where to work |
| --- | --- |
| An installed template fits | Play it with the beat's parameters |
| The same fitted action recurs | Reuse the named action and parameters |
| Fitted actions need coordination | [Join or overlap them](#combining-actions) |
| No installed template fits | [Compose commands](../laws/declaring.md) |
| No public mechanism fits | Follow [refusals](refusals.md#when-no-repair-holds) |

Use [scene recipes](scene-recipes.md) to find staged examples that combine supported roles and actions.

### Combining actions

<!-- @reference [Ozz partial blending](https://github.com/guillaumeblanc/ozz-animation/tree/744eb9d99f606eda849acb0b1204f7a3dc20bca1/samples/partial_blend) separates movement by body region. `AutoMovieMotionHumanChainCore` and `IAutoMovieMotionHumanInterruptRow` define AutoMovie's channel claims and cuts. -->

Use [interruptions and overlays](#operators) for continuous movement when serial actions would force a stop. Keep the approach and follow-through around a custom interval. Cut a template only within an admitted window. Enter partway only at a supported event or share. Prepare each action from the resolved entry.

For a walk or run that must end at the last footfall, use `until({ type: "event", event: "lastFootfall" })`. Check the next movement starts from the played plant at the intended speed.

Keep the carrier moving under a gesture only if it yields the required channels throughout. When the gesture changes support, travel or a held contact, join separate actions or prepare them together.

Establish required grips and support before entering a hang, climb or seated hold. Derive body-relative heights such as a landing root height from the performer's standing posture.

## Actions

### Action axes

<!-- @reference [FIBA Level 1 coaching manual](https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-level-manuals-level-1-eng.pdf), §2.1.1, illustrates an off-ball cut that opens space for a teammate. -->

| Axis | Settle |
| --- | --- |
| Base | What carries the body |
| Travel | Whether, where, gait and spacing from partner or target |
| Action | The template and parameters that fit the behavior |
| Effector | What acts or bears weight, and what each hand already holds |
| Target | What the action reaches, with its [affordance](../../development/entities.md#objects) |
| Object | The object involved and how the body relates to it |
| Partner | The performer's role where several perform one action |
| Force | External hit, shove, load or slip, within the beat's outcome |
| Manner | Effort, pace, count and how long it is held |
| Layer | Ongoing gaze, breath, listening or mood beneath the action |
| Timing | Relation to other actions, partners, hits, cues, dialogue and beats |

Use the installed defaults where they serve the choice. Return missing story choices to [concretization](../../story/correction/repair.md#concretization).

When one person's move changes another's options, compose the cue and the other person's choice together. Sync reactions to their cause using the law's studied reaction time where available.

Match travel to the visible steps. Carry speed through an intermediate mark on a continuing run. Give a stop or turn the support and weight transfer it needs.

### Props and custody

<!-- @reference `AutoMovieMotionHumanPerformance`, `AutoMovieMotionHumanObject`, `AutoMovieMotionHumanHandling`, `AutoMovieMotionHumanExchange`, `AutoMovieMotionHumanPropActs` and `AutoMovieMotionHumanCustody` in `@automovie/motions`. -->

Register each handled prop in `AutoMovieMotionHumanPerformance`. Drive its mesh from the performance's prop reader through custody, transfer and release.

### Forces and outcomes

Pass the scripted outcome and any external force to the action that owns the response. Handle infeasible outcomes under [refusals](refusals.md).

## Operators

<!-- @reference `AutoMovieMotionHumanChain.together` in `@automovie/motions`; Unreal Engine's [animation sync markers](https://dev.epicgames.com/documentation/unreal-engine/animation-sync-groups-in-unreal-engine?application_version=5.8) and [motion warping windows](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-warping-in-unreal-engine). -->

| Operator | The beat shows |
| --- | --- |
| `play` or `next` | One action, then the next |
| `until` | End the current action at a legal interruption |
| `over` | Perform a second action on channels the carrier yields |
| Performance layer | Add breathing, gaze or another admitted layer |
| `with` | Play independent chains in parallel |
| `together` | Start explicit role templates together after their lead-ins |
| `sync` | Align named action events or cues |

When combining all three, apply `until`, then `over`, then `sync`. After synchronization, check clearance and balance. Inspect cuts with `segments(subject)` because the schedule can retain the uncut end.

## Continuous joins

Check the displayed pose, speed, support, clearance, gait phase and custody on both sides of a join. Preserve intended discontinuities such as impact. Measure contact against the surface that moves with it, such as the actual rung or backrest. Keep the grasp until the played release or transfer.

For a handover, verify the contact, release and new holder at the transfer and on both sides. Each role needs a prepared action that declares its part of the transfer. `together` places both starts. Confirm the prepared law itself changes custody.

## Crowds and variation

Use the installed group capability. Take the group's action and affected count or rate from its beat and study.

Set proficiency and behavior through supported parameters. Use the film seed for bounded variation across takes. Check that different takes preserve the beat's timing constraints, contacts and outcome.
