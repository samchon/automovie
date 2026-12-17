# Requests

Plan each request from the screenplay scene and rendered hint. Record its interval, inputs, settings and prompt. A take is a result kept for inspection or use.

## Intervals

<!-- @reference The [OpenTimelineIO time range guide](https://opentimelineio.readthedocs.io/en/latest/tutorials/time-ranges.html) distinguishes trimmed media from the frames a transition needs. -->

Start with one continuous shot per request. Disable automatic cuts where supported. Combine shots only when the endpoint supports the planned edits. Make frame-accurate cuts in finishing.

Split for duration limits or observed drift. Time beats from hint frames and choose boundaries that preserve contact, speech and reaction.

Include and record transition handles. Fit [commissioned speech](../../audio/generated-sound.md).

## Adherence

<!-- @reference [LTX IC-LoRA](https://docs.ltx.io/open-source-model/usage-guides/ic-lo-ra/) documents per-region influence. [Luma Ray 3.2](https://docs.agents.lumalabs.ai/api/agents/operations/start-run/) uses different controls for depth and pose. -->

Decide what each input must preserve and what may vary. Stronger control can preserve unwanted details. Inspect the take even at maximum strength. Without a strength setting, vary the supported role or its instruction.

| The cue requires | Prepare |
| --- | --- |
| A readable route or relative position | Coarse blocking and camera |
| A decisive contact, release or reveal | Its state and timing in the hint |
| An opening or ending state | A matched frame in the supported role |
| An exact result on a given frame | A verified take, cut or rendered element |

Start with the simplest hint that shows each cue. Add detail or a supported control where it fails. If the hint works but the take loses the cue, change inputs or endpoint. Use verified finishing for unsupported effects. Keep the cue pending until verified.

## Inputs

Prepare [hints](hints.md) in roles the endpoint accepts together.

- Hint video or channels for motion and camera
- Canon references for identity and appearance
- [Shot frame](../../image/diffusion/conditioning.md#shot-frames) for a pose or view
- [Accepted take](continuity.md#chaining-requests) to continue motion
- Accepted audio or voice reference for commissioned speech

### Request render

Render the hint and [control channels](../../motion/shot.md#preserve-the-cue) in the format the receiver accepts. Derive `durationSeconds` from the whole frame count and rate. Match the crop, camera, temporal boundaries and frame anchors across inputs.

## Record

<!-- @reference `IAutoMovieGeneratedAcquisition.inputs` and `IAutoMovieControlRecord` in `@automovie/interface`. -->

Include the scene file, hint interval, input roles and controls in the [request record](../../production/media-records.md#records). Locate cues by beat address or fixed passage and intervals in the [verified render report](../../production/media-records.md#render-reports)'s `cut`. Inspect submitted frames through transitions.

If the model receives guide passes, record the passes and frames it receives. Cite that render's `controls/record.json` asset path in `IAutoMovieGeneratedAcquisition.inputs`.

### Cue coverage

For each required cue, record the input or prompt passage that carries it. Check entry and exit states for beats that span requests. If finishing supplies the cue, record its source and placement.
