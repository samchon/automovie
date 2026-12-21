# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.supportTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A co-moving dock transfer requires an explicit docking service; when unavailable, the call returns a structured service refusal naming the docking requirement rather than publishing a transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanCarrier.supportTransfer binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"a docking refusal keeps the missing dock surfaces and the co-moving requirement"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` calls `AutoMovieMotionHumanCarrier.supportTransfer` with `docking: "co-moving"` and verifies it returns `success: false`, `value: null`, and a `service` finding at `path: "supportTransfer.docking"`. Playing a transfer onto a staged dock is not exercised by this unit test.
