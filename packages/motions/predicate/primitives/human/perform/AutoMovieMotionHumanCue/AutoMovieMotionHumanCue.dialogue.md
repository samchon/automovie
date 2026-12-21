# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.dialogue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Mark line boundaries, accents, phrases and named marks. Keep earlier valid lines on refusal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanCue.dialogue` returns `{ type: "dialogue", lines }` directly without sorting lines, validating accent ranges or emitting cue arrays locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Tests in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` prepare dialogue tracks through `motionSession().motion.prepare`, checking out-of-order line sorting, id-local twin cues, accents, phrase endings, named marks, and refusals for out-of-line cues, duplicate ids, unmarked ids and duplicate marks while preserving valid earlier lines.
