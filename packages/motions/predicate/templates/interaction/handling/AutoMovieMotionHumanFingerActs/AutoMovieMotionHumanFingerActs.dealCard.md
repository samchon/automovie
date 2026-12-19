# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.dealCard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held card's approach to a fixed destination frame, a hold before release and a return, declaring the placement at `cardLanded` and release at the decisive `cardDealt`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsDealCard.ts#fingerActsDealCard`, which delegates to `placePiece` to emit a `custodyPlace` declaration, approach/landed/released phase records and `recoveredCuts` from the authored piece, target and times, bound to `PIECE_PLACEMENT`. The Motion compiler solves the card and hand path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFingerActs.dealCard` keeps its promise: Motion template. It composes a held card's approach to a fixed destination frame, a hold before release and a return, declaring the placement at `cardLanded` and release at the decisive `cardDealt`. The SDK test coverage in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` (finger-deal-card) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
