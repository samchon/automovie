# Requests

## Intervals

<!-- @reference The [OpenTimelineIO time range guide](https://opentimelineio.readthedocs.io/en/latest/tutorials/time-ranges.html) distinguishes trimmed media from the frames a transition needs. -->

Start with one continuous shot per request (disabling automatic cuts where supported) and cut frame-accurately in finishing. Split for duration limits or drift at boundaries preserving contact, speech and reaction, including recorded transition handles.

## Adherence

<!-- @reference [LTX IC-LoRA](https://docs.ltx.io/open-source-model/usage-guides/ic-lo-ra/) documents per-region influence. [Luma Ray 3.2](https://docs.agents.lumalabs.ai/api/agents/operations/start-run/) uses different controls for depth and pose. -->

Guides influence outputs without reproducing frames verbatim. Choose the simplest guide that preserves each cue:

| Required cue | Prepare |
| --- | --- |
| Readable route or relative position | Coarse blocking and camera |
| Decisive contact, release or reveal | Its state and timing in the hint |
| Opening or ending state | Matched frame in its supported anchor role |
| Exact result on a specific frame | Verified take, cut or rendered element |

Add detail or a [control channel](../../motion/shot.md#preserve-the-cue) only when a simpler hint loses the cue; if the hint succeeds and the take fails, adjust inputs, switch endpoints or supply the cue in finishing, keeping it pending until verified.

## Inputs

Combine only roles the endpoint accepts together:

- Hint video: send as edit source, or as reference naming what it supplies (blocking, camera).
- Control channels: render with the hint in the [receiver's format](../../motion/shot.md#align-the-controls) with matched crop, camera, bounds and anchors; supply readable blockouts for gray-layout adapters, noting the built-in material channel carries base color only.
- Canon references: bind as elements where supported and check restrictions on photorealistic subjects.
- [Shot frames](../../image/render-control.md#shot-frames): pass as first or last frame anchors.
- [Accepted takes](#chaining-requests): pass to continue motion.
- Adopted dialogue audio or voice reference: pass when the endpoint drives matching mouth or gesture.

### Chaining requests

<!-- @reference The [VACE user guide](https://github.com/ali-vilab/VACE/blob/main/UserGuide.md) describes extension from selected frames. -->

When the endpoint accepts both hint and continuation clip, pass the accepted take's tail within input limits; otherwise start from a lossless or high-bit-depth pre-drift frame with recorded pose and state. If neither preserves the hint, cut to preserve the beat or escalate an unbroken-shot requirement to the model or scope owner.

Reuse canon references and the shared description until a scripted change, verifying identity, light, color and motion across joins (a compatible checkpoint may use a [LoRA](../../image/prompting.md#consistency) trained on accepted frames).

## Record

<!-- @reference `IAutoMovieGeneratedAcquisition.inputs` and `IAutoMovieControlRecord` in `@automovie/interface`. -->

Log scene file, hint interval, input roles and controls in the [request record](../../production/media-records.md#records), locating cues by beat address or passage and `cut` intervals in the [verified render report](../../production/media-records.md#render-reports). Cite guide passes and `controls/record.json` in `IAutoMovieGeneratedAcquisition.inputs`, map each required cue to its input, prompt or finishing source and verify entry/exit states across requests.
