---
name: takes
description: Requests compiler takes, checks replay across rates and preserves the stored track exactly.
---

# Takes

## Prepare once, then sample by time

Submit the composition and requested outputs to the [compiler SDK](../../../../.agents/skills/project/SKILL.md#compiler-ownership). Bind its display, prop and textile readers before recording. Read every published presentation timestamp once, including the exact end. Keep only complete frames if recording stops early. Guard sampling with [work-count guards](../../../../.agents/skills/development/testing/unit.md#work-count-guards).

Time preparation, sampling and packing separately. Report the stage a refused take reached.

### Several rates

Request each rate through the same compiler session. Keep `SCENE_FPS` a divisor of `FILM_FPS`, so every stored frame time is also a film frame time.

After changing preparation or sampling, require `compareTakeRates` to find no mismatch between the two recordings. [Replay](../../../../packages/motions/.agents/skills/verification/replay.md#challenge-playback) the decoded track in every seek order as well.

## Refusals apart from errors

A package refusal is a result that carries its findings. An exception is an error that names the operation it interrupted. Never turn one into the other.

- A preview may show the admitted prefix of a refused take beside its refusal. A bake, a check or a profile never admits a refused value.
- Keep warnings and errors in their order. A later error surfaces after an earlier warning, and an earlier refusal stays in the report when a later exception ends the take.

## Exact storage

Quantize positions and quaternion components once, while recording. Widen every value of a track to the wider stored width when any position leaves the narrower range, rather than clip it. Store each later frame as its wrapped difference from the frame before, so decoding restores each stored integer exactly.

Before admitting a take, decode its stored form and compare its duration, authored entity motion and water surfaces with the computed take.

### Held props

A grip can close or open between two stored frames. Store each compiler-issued custody span with its exact closing and release seconds and the prop's frame in the carrying bone. Give the decoded track to the compiler reader. Check that the held prop follows the decoded bone between frames. Interpolating its world placement would slide it through the hand.

When custody cannot be read, refuse the take. Never store it without its spans.
