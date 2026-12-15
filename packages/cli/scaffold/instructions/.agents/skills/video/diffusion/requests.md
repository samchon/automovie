# Requests

Plan each request from a screenplay scene and the rendered hint. A request records an interval, its inputs and settings, and a prompt. A take is a result kept for inspection or use.

## Intervals

<!-- @reference The [OpenTimelineIO time range guide](https://opentimelineio.readthedocs.io/en/latest/tutorials/time-ranges.html) distinguishes trimmed media from the frames a transition needs. -->

Start with one request per composed shot. Combine shots when the endpoint supports the edits the scene needs. Ask for a continuous shot and disable automatic cuts if the endpoint lets you. Cut in finishing where the delivery needs a frame-accurate edit.

Split a shot when the endpoint's duration or the observed drift calls for it. Choose a boundary that preserves contact, speech and reaction across the edit. Time beats from the rendered hint frames.

Include the extra frames the planned transitions need and record those handles. Fit commissioned speech under [generated sound](../../audio/generated-sound.md).

## Adherence

<!-- @reference [LTX IC-LoRA](https://docs.ltx.io/open-source-model/usage-guides/ic-lo-ra/) documents per-region influence. [Luma Ray 3.2](https://docs.agents.lumalabs.ai/api/agents/operations/start-run/) uses different controls for depth and pose. -->

For each required cue, identify what must carry through generation and what the model can vary. Treat adherence as a property of that cue and input. A stronger control may also keep unwanted features of the hint. Check the actual take even at maximum strength. Where no strength setting is exposed, vary the supported input role or the instruction tied to it.

| The cue requires | Prepare |
| --- | --- |
| A readable route or relative position | Coarse blocking and camera |
| A decisive contact, release or reveal | Its state and timing in the hint |
| An opening or ending state | A matched frame in the supported role |
| An exact result on a given frame | A verified take, cut or rendered element |

Begin with the simplest hint that can depict the required cues. Increase detail or use a supported control at the cue that fails. If the hint reads correctly and the take still loses the cue, change the inputs or endpoint. For effects the model cannot carry, use a verified finishing path. Keep the cue pending until its delivery is known.

## Inputs

Choose from these roles according to what the endpoint accepts together. Prepare them under [hints](hints.md).

- Hint video or channels for motion and camera
- Canon references for identity and appearance
- [Shot frame](../../image/diffusion/conditioning.md#shot-frames) for a pose or view
- [Accepted take](continuity.md#chaining-requests) to continue motion
- Accepted audio or voice reference for commissioned speech

### Request render

Render the hint and [control channels](../../motion/control-channels.md) in the format the receiver accepts. Derive `durationSeconds` from the whole frame count and rate. Match the crop, camera, temporal boundaries and frame anchors across inputs.

## Record

<!-- @reference `IAutoMovieGeneratedAcquisition.inputs` and `IAutoMovieControlRecord` in `@automovie/interface`. -->

Record the scene file, hint interval, input roles and selected controls under [request record](../../production/media-records.md#records). Locate cues by beat address or a passage in fixed text. Locate the interval in the [verified render report](../../production/media-records.md#render-reports)'s `cut`. Inspect the submitted frames through any transition.

If the model receives guide passes, record the passes and frames it receives. Cite that render's `controls/record.json` asset path in `IAutoMovieGeneratedAcquisition.inputs`.

### Cue coverage

For each required cue, record the input or prompt passage that carries it. Check entry and exit states for beats that span requests. If finishing supplies the cue, record its source and placement.
