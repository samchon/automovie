---
name: takes
description: Requests compiler takes, checks replay across rates and preserves the stored track exactly.
---

# Takes

## Prepare once, then sample by time

Submit the composition and requested outputs to the [compiler SDK](../../../../.agents/skills/project/SKILL.md#compiler-ownership). Bind its display, prop and textile readers before recording. Read every published presentation timestamp once, including the exact end. Keep only complete frames if recording stops early. Verify that sample count never multiplies placement solves or preparation independent of the frame grid.

Time preparation, sampling and packing separately. Report the stage a refused take reached.

### Several rates

Request each rate through the same compiler session. Let the compiler share rate-independent work and issue rate-specific samples. Scenes are stored at `SCENE_FPS` and the playground plays at `FILM_FPS`. Keep the scene rate a divisor of the film rate so every stored second is also a film second.

After changing preparation or sampling, require `compareTakeRates` to find no mismatch between the two recordings. [Replay](../../../../packages/motions/.agents/skills/verification/replay.md#challenge-playback) the decoded track in every seek order as well.

## Refusals apart from errors

A package refusal is a result that carries its findings. An exception is an error that names the operation it interrupted. Never turn one into the other.

- A preview may show the admitted prefix of a refused take beside its refusal. A bake, a check or a profile never admits a refused value.
- Keep warnings and errors in their order. A later error must surface after an earlier warning, and an earlier refusal stays in the report when a later exception ends the take.

## Reuse by content

Store the identity issued for the composition, rate and source snapshot. Ask the compiler to admit the result on replay and before publication. A changed source must invalidate stale work. Never infer reuse from a scene name, local hash or a previous successful read.

## Exact storage

Quantize once while recording: positions to millimetres, and quaternion components to steps of $1/32767$. Rounding then errs by at most $0.5\,\text{mm}$ and $1/65534$ per component. Widen every value of a track to 32 bits when any position leaves the 16-bit range, rather than clip it.

Store each later frame as its difference from the same value one frame earlier, wrapped to the stored width of $b$ bits. With $w$ values per frame,

$$d_i \equiv v_i - v_{i-w} \pmod{2^b}, \qquad v_i \equiv v_{i-w} + d_i \pmod{2^b}.$$

Every $v_i$ already fits the width, so decoding restores each stored integer exactly. Before admitting a take, decode its stored form and compare its duration and authored entity motion with the computed take.

### Held props

A grip can close or open between two stored frames. Store each compiler-issued custody span with its exact closing and release seconds and the prop's frame in the carrying bone. Give the decoded track to the compiler reader. Check that the held prop follows the decoded bone between frames. Interpolating its world placement would slide it through the hand.

When custody cannot be read, refuse the take. Never store it without its spans.
