# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes one held banknote or coin's placement on its fixed destination with the decisive `pieceCounted` release, through an approach, landed hold and release phase sequence.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsCountMoney.ts#fingerActsCountMoney`, which forwards to `placePiece` to build the `custodyPlace` operand, named phase records and cut table from authored piece/target/time data before binding `PIECE_PLACEMENT`. The Motion compiler solves the piece and hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFingerActs.countMoney: Motion template. It composes one held banknote or coin's placement on its fixed destination with the decisive `pieceCounted` release, through an approach, landed hold and release phase sequence. The feature case `finger-count-money` in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` stages a stock banknote already pinched at its `grip` in the right hand of an average performer. It counts the note by its `base` onto an upright world mark at (-0.2, 0.95, 0.3), with 0.6 s approach, 0.2 s hold and 0.5 s recover. It requires `pieceLanded` before `pieceCounted`, the note's `base` to meet the mark within 0.01 m at `pieceLanded` and at the film's end, the right hand to grip the note at `pieceLanded`, and no grip on it at the film's end.
