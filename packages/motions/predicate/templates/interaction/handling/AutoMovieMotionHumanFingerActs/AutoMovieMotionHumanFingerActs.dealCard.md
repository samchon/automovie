# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.dealCard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held card's approach to a fixed destination frame, a hold before release and a return, declaring the placement at `cardLanded` and release at the decisive `cardDealt`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsDealCard.ts#fingerActsDealCard`, which delegates to `placePiece` to emit a `custodyPlace` declaration, approach/landed/released phase records and `recoveredCuts` from the authored piece, target and times, bound to `PIECE_PLACEMENT`. The Motion compiler solves the card and hand path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFingerActs.dealCard: Motion template. It composes a held card's approach to a fixed destination frame, a hold before release and a return, declaring the placement at `cardLanded` and release at the decisive `cardDealt`. The feature case `finger-deal-card` in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` stages a stock playing card already pinched at its `grip` in the right hand of an average performer. It deals the card by its `base` to an upright world mark at (-0.2, 0.95, 0.3), with 0.6 s approach, 0.2 s hold and 0.5 s recover. It requires `cardLanded` before `cardDealt`, the card's `base` to meet the mark within 0.01 m at `cardLanded` and at the film's end, the right hand to grip the card at `cardLanded`, and no grip on it at the film's end.
