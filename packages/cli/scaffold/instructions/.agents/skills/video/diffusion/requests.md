# Requests

## Intervals

<!-- @reference The [OpenTimelineIO time range guide](https://opentimelineio.readthedocs.io/en/latest/tutorials/time-ranges.html) distinguishes trimmed media from the frames a transition needs. -->

Start with one continuous shot per request, with automatic cuts disabled where supported, and make frame-accurate cuts in finishing. Split for duration limits or observed drift at boundaries that preserve contact, speech and reaction. Include and record transition handles.

## Adherence

<!-- @reference [LTX IC-LoRA](https://docs.ltx.io/open-source-model/usage-guides/ic-lo-ra/) documents per-region influence. [Luma Ray 3.2](https://docs.agents.lumalabs.ai/api/agents/operations/start-run/) uses different controls for depth and pose. -->

A guide influences the result without reproducing its frames, even at maximum strength. Decide what each input must preserve and what may vary.

| The cue requires | Prepare |
| --- | --- |
| A readable route or relative position | Coarse blocking and camera |
| A decisive contact, release or reveal | Its state and timing in the hint |
| An opening or ending state | A matched frame in the supported role |
| An exact result on a given frame | A verified take, cut or rendered element |

Start with the simplest hint that shows each cue. Where it fails, add detail or a [control channel](../../motion/shot.md#preserve-the-cue). If the hint works but the take loses the cue, change inputs or endpoint, or supply the cue in finishing. Keep the cue pending until verified.

## Inputs

Combine only roles the endpoint accepts together.

- **Hint video.** For an edit, send it as the source. For reference generation, send it as a reference and name what it supplies, such as blocking or camera movement.
- **Control channels.** Render them with the hint in the [format the receiver accepts](../../motion/shot.md#align-the-controls), with crop, camera, temporal boundaries and frame anchors matched across inputs. Give a gray-layout adapter a readable blockout and any required first frame. The installed material channel supplies base color; supply other properties separately or change receivers.
- **Canon references** for identity and appearance, bound as elements where supported. Check whether the endpoint restricts photorealistic ones.
- **A [shot frame](../../image/render-control.md#shot-frames)** for a pose or view, in its timed role as first or last frame.
- **An [accepted take](#chaining-requests)** to continue motion.
- **Adopted dialogue audio** or a voice reference, when the endpoint can make the matching mouth or gesture.

### Chaining requests

<!-- @reference The [VACE user guide](https://github.com/ali-vilab/VACE/blob/main/UserGuide.md) describes extension from selected frames. -->

When the endpoint accepts the hint and a continuation clip together, pass the accepted take's ending and count it toward the input limit. Otherwise use a starting frame from before drift begins, lossless or high-bit-depth where available, and record its pose and state.

If neither method preserves the hint, plan a cut that preserves the beat. Refer a required unbroken shot to the model or scope owner.

Reuse canon references and the shared description until a scripted change, and check identity, light, color and motion across requests. A compatible checkpoint may use a [LoRA](../../image/prompting.md#consistency) trained on accepted frames.

## Record

<!-- @reference `IAutoMovieGeneratedAcquisition.inputs` and `IAutoMovieControlRecord` in `@automovie/interface`. -->

Add the scene file, hint interval, input roles and controls to the [request record](../../production/media-records.md#records). Locate cues by beat address or fixed passage and by intervals in the [verified render report](../../production/media-records.md#render-reports)'s `cut`. When the model receives guide passes, record which, and cite that render's `controls/record.json` in `IAutoMovieGeneratedAcquisition.inputs`.

For each required cue, record the input or prompt passage that carries it, or its source and placement if finishing supplies it. Check entry and exit states for beats that span requests.
