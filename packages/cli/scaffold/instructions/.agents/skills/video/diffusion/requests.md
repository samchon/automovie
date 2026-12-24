# Requests

## Intervals

Start with one continuous shot per request, with automatic cuts disabled where supported, and make frame-accurate cuts in finishing. Split a long shot where contact, speech and reaction survive the join. Include and record transition handles.

## Adherence

A guide influences the result without reproducing its frames, even at maximum strength.

| The cue requires | Prepare |
| --- | --- |
| A readable route or relative position | Coarse blocking and camera |
| A decisive contact, release or reveal | Its state and timing in the hint |
| An opening or ending state | A matched frame in the supported role |
| An exact result on a given frame | A verified take, cut or rendered element |

Start with the simplest hint that shows each cue. Where it fails, add detail or a [control channel](../../motion/shot.md#preserve-the-cue). If the hint works but the take loses the cue, change inputs or endpoint, or supply the cue in finishing.

## Inputs

Combine only roles the endpoint accepts together.

- **Hint video.** For an edit, send it as the source. For reference generation, send it as a reference and name what it supplies, such as blocking or camera movement.
- **Control channels.** Render them with the hint in the [format the receiver accepts](../../motion/shot.md#align-the-controls). Give a gray-layout adapter a readable blockout and any required first frame. The installed material channel supplies base color only.
- **Canon references** for identity and appearance, bound as elements where supported. Check whether the endpoint restricts photorealistic ones.
- **A [shot frame](../../image/render-control.md#shot-frames)** as first or last frame.
- **An [accepted take](#chaining-requests)** to continue motion.
- **Adopted dialogue audio** or a voice reference, when the endpoint can make the matching mouth or gesture.

### Chaining requests

<!-- @reference The [VACE user guide](https://github.com/ali-vilab/VACE/blob/main/UserGuide.md) describes extension from selected frames. -->

When the endpoint accepts the hint and a continuation clip together, pass the accepted take's ending and count it toward the input limit. Otherwise use a starting frame from before drift begins, lossless where available. If neither preserves the hint, plan a cut that preserves the beat, and refer a required unbroken shot to the model or scope owner.

Check identity, light, color and motion across requests.

## Record

<!-- @reference `IAutoMovieGeneratedAcquisition.inputs` and `IAutoMovieControlRecord` in `@automovie/interface`. -->

Add the scene file, hint interval, input roles and controls to the [request record](../../production/media-records.md#records). Locate cues by beat address and by intervals in the [verified render report](../../production/media-records.md#render-reports)'s `cut`. When the model receives guide passes, record which, and cite that render's `controls/record.json` in `IAutoMovieGeneratedAcquisition.inputs`.

For each required cue, record what carries it: the input, the prompt passage, or its source and placement if finishing supplies it.
