# Film sound

Source additional beds, effects and score through [acquisition](acquisition.md).

## Sound across cuts

<!-- @reference [Vimeo's guide to film cuts](https://vimeo.com/blog/post/guide-to-film-cuts) on J-cuts and L-cuts. -->

When sound drives a reveal or response, track when the character hears it, when the audience hears it and when its source appears. Check that order in the delivered cut with picture and sound together.

## Separation

<!-- @reference [Sound Demixing Challenge 2023](https://arxiv.org/html/2308.06981v4) evaluates film stems. [AudioShake](https://www.audioshake.ai/products/dialogue-music-effects-separation) is a commercial implementation. -->

Keep dialogue, music and effects on separate tracks for independent editing or stem delivery. If a mixed take needs separate tracks or a replacement line or bed, isolate the material before remixing. Choose a separator that meets all these conditions.

- It preserves dialogue, music and effects as separate stems. Voice-only extraction loses the bed.
- It handles effects reliably on real film mixes, beyond tests on synthetic mixes.
- Its stems sum to the original mix at the original level.
- Its code and weights permit commercial use.
- It supports the film’s sample rate and channels.

Test it on the affected take. [Listen](listening.md#listening-and-acceptance) for lost expression, residual sound and damage to the bed in the repaired mix.

## Ambience and score

For a continuous space, carry its ambience across cuts. Keep usable take audio and replace or bridge a discontinuity only where the edit calls for it. When adding a score, keep it on its own track.

## Loudness

Use the agreed release specification, such as [EBU R 128](https://tech.ebu.ch/publications/r128). Ask the user if it is unsettled. Record the integrated loudness target, tolerance, measurement scope and true-peak limit in the [delivery profile](../production/project-context.md#the-delivery-profile).

Measure loudness and true peak on the decoded mix under [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770). Gate on dialogue when required. [Listen](listening.md#listening-and-acceptance) for the intelligibility and masking the beat requires.

For a direct 3D film, put the profile targets in the render’s loudness record.
