# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sitDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sitting down from standing onto a seat as a support part with foot, pelvis and optional crossed-foot contacts, trunk and seated posture keys and an ending seated state for the Motion compiler to solve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareSitting, which only builds literal contacts and posture keys from the authored times, seat, back and legs, taking the seated key from SEATED_POSTURES and the forward key from the published trunk pitch; no seat reach or joint fit is calculated there, and the compiler resolves the seat.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.sitDown declares: It declares sitting down from standing onto a seat as a support part with foot, pelvis and optional crossed-foot contacts, trunk and seated posture keys and an ending seated state for the Motion compiler to solve. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("sitDown lowers onto a seat and ends seated, while a nonsensical seat is refused") verifies AutoMovieMotionHumanBase.sitDown through AutoMovieMotionCompiler.human: the authored seat and instants compile to a seated end with the seat contact and deterministic continuous in-range posture, while an unreachable low seat is refused with its reason.
