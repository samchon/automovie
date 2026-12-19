# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.prepareJacketSeat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns a custody-place declaration from src/internal/wardrobe/declareJacketSeat.ts#declareJacketSeat for the held jacket, carrying hand and start/worn/end instants, or without a hand a `sided` one whose holder rule the Motion compiler resolves; the Motion compiler places the wear socket.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.prepareJacketSeat forwards to declareJacketSeat, which copies the jacket's wear socket, hand and instants into a custody-place declaration without evaluating any collar fit.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanWardrobe.prepareJacketSeat` declares a custody placement on the performer's collar for a held jacket, naming the chosen hand, start/worn/end instants, wear via, chest link target and offset collar with the jacket's holder as the default; its test `prepareJacketSeat declares a collar placement on the chosen hand and instants` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` checks that returned placement and its option-changed counterpart.
