# Requests

## Intervals

<!-- @reference The [OpenTimelineIO time range guide](https://opentimelineio.readthedocs.io/en/latest/tutorials/time-ranges.html) distinguishes trimmed media from the frames a transition needs. -->

Start with one continuous shot per request. Disable automatic cuts where supported. Cut to exact frames in finishing. For duration limits or drift, split where contact, speech and reaction hold. Include recorded transition handles.

## Adherence

<!-- @reference [LTX IC-LoRA](https://docs.ltx.io/open-source-model/usage-guides/ic-lo-ra/) documents per-region influence. [Luma Ray 3.2](https://docs.agents.lumalabs.ai/api/agents/operations/start-run/) uses different controls for depth and pose. -->

Guides influence output without copying frames exactly. Choose the simplest guide that preserves each cue.

| Required cue | Prepare |
| --- | --- |
| Readable route or relative position | Coarse blocking and camera |
| Decisive contact, release or reveal | Its state and timing in the hint |
| Opening or ending state | Matched frame in its supported anchor role |
| Exact result on a specific frame | Verified take, cut or rendered element |

Add detail or a [control channel](../../motion/shot.md#preserve-the-cue) only when a simpler hint loses the cue. If the hint succeeds but the take fails, adjust inputs, switch endpoints or supply the cue in finishing. Keep it pending until verified.

## Inputs

Combine only roles the endpoint accepts together.

- Send hint video as edit source or as a reference for named features (blocking, camera).
- Render controls with the hint in the [receiver's format](../../motion/shot.md#align-the-controls). Match crop, camera, bounds and anchors. Supply readable blockouts for gray-layout adapters. The built-in material channel carries only base color.
- Bind canon references as elements where supported and check restrictions on photorealistic subjects.
- Use [shot frames](../../image/render-control.md#shot-frames) as first or last frame anchors.
- Continue motion from [accepted takes](#chaining-requests).
- Pass adopted dialogue audio or a voice reference when the endpoint drives matching mouth or gesture.

### Chaining requests

<!-- @reference The [VACE user guide](https://github.com/ali-vilab/VACE/blob/main/UserGuide.md) describes extension from selected frames. -->

1. If the endpoint accepts a hint and continuation clip together, send the hint with the end of the accepted take within input limits.
2. Otherwise start from a lossless or high-bit-depth frame before the drift. Record its pose and state.
3. If neither preserves the hint, cut to preserve the beat. For a required unbroken shot, refer the decision to the model or scope owner instead.

Reuse canon references and the shared description until a scripted change. Verify identity, light, color and motion across joins.

Compatible checkpoints may use a [LoRA](../../image/prompting.md#consistency) trained on accepted frames.

## Record

<!-- @reference `IAutoMovieGeneratedAcquisition.inputs` and `IAutoMovieControlRecord` in `@automovie/interface`. -->

Log the scene file, hint interval, input roles and controls in the [request record](../../production/media-records.md#records). Cite guide passes and `controls/record.json` in `IAutoMovieGeneratedAcquisition.inputs`.

Locate cues by beat address or passage and `cut` intervals in the [verified render report](../../production/media-records.md#render-reports). Map each required cue to its input, prompt or finishing source. Verify entry and exit states across requests.
