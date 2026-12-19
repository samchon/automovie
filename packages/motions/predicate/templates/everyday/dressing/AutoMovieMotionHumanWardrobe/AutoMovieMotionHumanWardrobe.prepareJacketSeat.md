# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.prepareJacketSeat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns an IAutoMovieMotionHumanPartCustodyPlace declaration from src/internal/wardrobe/declareJacketSeat.ts#declareJacketSeat for the held jacket, carrying hand and start/worn/end instants; the Motion compiler places the wear socket.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.prepareJacketSeat forwards to declareJacketSeat, which copies the jacket's wear socket, hand and instants into a custody-place declaration without evaluating any collar fit.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWardrobe.prepareJacketSeat declares: Returns an IAutoMovieMotionHumanPartCustodyPlace declaration from src/internal/wardrobe/declareJacketSeat.ts#declareJacketSeat for the held jacket, carrying hand and start/worn/end instants; the Motion compiler places the wear socket. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
