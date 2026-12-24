# src/models/gym/AutoMovieArchetypeJumpRope.ts#AutoMovieArchetypeJumpRope.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Without a swing the cord lies straight on the floor between its handles. With one it is a fixed loop that a crank turns about them. The rope keeps its arch and never lags, whips or touches down: `src/internal/training-apparatus/declareJumpRope.ts` names the engine's loose cord, which replaces the stiff pieces and their crank.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A named cable and handle give the lengths, or the author states them. The loop's length is a law over two legs and a half circle, which the compiler adds up, and a row holds it within the cable. The loose cord takes the place of both, as the `@todo` in `src/internal/training-apparatus/declareJumpRope.ts` says.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A mechanism test turns the loop by 180 degrees while the handles stay, checks its length against the arch and reports a loop longer than the cable. Unit tests lay every pair of a named cable and handle and an author's own rope straight on the floor, turn that rope's loop a quarter, and report a loop longer than its cable or narrower than its cord. The gym case lays the rope out straight. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
