# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes one held banknote or coin's placement on its fixed destination with the decisive `pieceCounted` release, through an approach, landed hold and release phase sequence.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsCountMoney.ts#fingerActsCountMoney`, which forwards to `placePiece` to build the `custodyPlace` operand, named phase records and cut table from authored piece/target/time data before binding `PIECE_PLACEMENT`. The Motion compiler solves the piece and hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFingerActs.countMoney: Motion template. It composes one held banknote or coin's placement on its fixed destination with the decisive `pieceCounted` release, through an approach, landed hold and release phase sequence. The concrete case `finger-count-money` in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` exercises `AutoMovieMotionHumanFingerActs.countMoney` through the public motion composition.
