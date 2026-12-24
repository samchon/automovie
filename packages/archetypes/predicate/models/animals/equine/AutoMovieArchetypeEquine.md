# src/models/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.equid

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A specimen's body and one kind of tack are declared in a single rest frame. Straps, pads and saddle panels are stated as wrapped, draped or cast onto the trunk, and stirrups hang on declared swing, leather and level joints, so the compiler finds where each meets the horse. The author may replace any joint's range. How fast the animal steps is left to its gait. Two places wait for the engine. The straps in `declareEquineTack.ts` keep the form they are laid in and do not bend with the moving horse. In `declareQuadrupedEntity.ts` the body still says which way each leg folds as it swings and names the kind of each contact. Repair: a strap that bends on a moving body, contacts without a kind, and a gait that folds a leg by its joints' limits.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Height, girth, mass and every size of the selected tack are required dimensions with limits. The barrel's radii are an ellipse law over the girth. The tack's remaining sizes are the author's `fittings`, with a stock set where one is absent. The iron's rails and rings stand at sums of those stated heights and thicknesses.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeEquine.test.ts` doubles the lengths and asks for the same weighed mass, reports several missing measures together, and hangs the udder 0.15 m under the mare's trunk. `equineTack.test.ts` keeps the weighed total under all ten kinds of tack and gives four of them an author's own sizes. It also lays a harness and a pack of five, seven and eight facets. The tests of the author's sizes and of the facets are written and have not run. Repair: run them in CI.

- satisfied: false
