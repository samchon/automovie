---
name: takes
description: Requests compiler takes, checks replay across rates and preserves the stored track exactly.
---

# Takes

## Prepare once, then sample by time

Submit the composition and requested outputs to the [compiler SDK](../../../../.agents/skills/project/SKILL.md#compiler-ownership). Bind its display, prop and textile readers before recording. Read every published presentation timestamp once, including the exact end. Keep only complete frames if recording stops early. Guard sampling with [work-count guards](../../../../.agents/skills/development/testing/unit.md#work-count-guards).

Time preparation, sampling and packing separately. Report the stage at which a take stopped.

### Several rates

Request each rate through the same compiler session. Keep `SCENE_FPS` a divisor of `FILM_FPS`, so every stored frame time is also a film frame time.

After changing preparation or sampling, require `compareTakeRates` to find no mismatch between the two recordings. [Replay](../../../../.agents/skills/development/testing/unit.md#work-count-guards) the decoded track in every seek order as well.

## Draw every take

Record what can be drawn and store what is wrong with it in the take's `errors`. Every player and the bake show such a take together with its findings. A scene check fails on them and still judges the drawn motion. A take is null only when its composition leaves nothing to draw.

- Leave out only what cannot be read. A failed action is skipped, an unreadable object keeps its last placement, and the rest of the film plays on.
- Add a finding for each part left out or replaced. It names the subject, the input and what is shown instead. An exception becomes a finding that names the reader it interrupted.
- Keep warnings and errors in their order. A later error follows an earlier warning, and earlier findings stay in the report when a later exception ends the take.

## Exact storage

Quantize positions and quaternion components once, while recording. Widen every value of a track to the wider stored width when any position leaves the narrower range, rather than clip it. Store each later frame as its wrapped difference from the frame before, so decoding restores each stored integer exactly.

Before judging a take, decode its stored form and compare its duration, authored entity motion and water surfaces with the computed take.

### Held props

A grip can close or open between two stored frames. Store each compiler-issued custody span with its exact closing and release seconds and the prop's frame in the carrying bone. Give the decoded track to the compiler reader. Check that the held prop follows the decoded bone between frames. Interpolating its world placement would slide it through the hand.

When a custody span cannot be read, store the take without that span and add a finding for it. The prop then follows its own stored frames.
