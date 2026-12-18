# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.prepareJacketSeat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns an IAutoMovieMotionHumanPartCustodyPlace declaration from src/internal/wardrobe/declareJacketSeat.ts#declareJacketSeat for the held jacket, carrying hand and start/worn/end instants; the Motion compiler places the wear socket.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.prepareJacketSeat forwards to declareJacketSeat, which copies the jacket's wear socket, hand and instants into a custody-place declaration without evaluating any collar fit.
