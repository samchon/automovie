---
name: takes
description: Computes, reuses and stores scene takes exactly, keeping package refusals apart from errors.
---

# Takes

## Prepare once, then sample by time

Plan the composition and bind every display, prop reader and textile track before the first sample. Only the sampling stage may scale with the frame count. Sample every frame of the film rate and the exact end, read each timestamp once, and keep only complete frames when sampling stops early.

Time preparation, sampling and packing separately. Report the stage a refused take reached.

## Refusals apart from errors

A package refusal is a result that carries its findings. An exception is an error that names the operation it interrupted. Never turn one into the other.

- A preview may show the admitted prefix of a refused take beside its refusal. A bake, a check or a profile never admits a refused value.
- Keep warnings and errors in their order. A later error must surface after an earlier warning, and an earlier refusal stays in the report when a later exception ends the take.

## Reuse by content

Key a computed take by its composition's content, its rate and the source snapshot that computed it. Equal content must give an equal key. Two spellings of equal content, such as another key order, may compute twice. Distinct content shares a result only through a hash collision.

Reject a result filed after its sources changed. Reuse a prepared performance for a later request only under the same composition key.

## Exact storage

Quantize once while recording: positions to millimetres, and quaternion components to steps of $1/32767$. Rounding then errs by at most $0.5\,\text{mm}$ and $1/65534$ per component. Widen every value of a track to 32 bits when any position leaves the 16-bit range, rather than clip it.

Store each later frame as its difference from the same value one frame earlier, wrapped to the stored width of $b$ bits. With $w$ values per frame,

$$d_i \equiv v_i - v_{i-w} \pmod{2^b}, \qquad v_i \equiv v_{i-w} + d_i \pmod{2^b}.$$

Every $v_i$ already fits the width, so decoding restores each stored integer exactly. Before admitting a take, decode its stored form and compare its duration and authored entity motion with the computed take.
