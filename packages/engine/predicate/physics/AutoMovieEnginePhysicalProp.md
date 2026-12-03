# src/physics/AutoMovieEnginePhysicalProp.ts#AutoMovieEnginePhysicalProp.ISlidePlan

## @evidence contracts/development/common.md#meaningful-documentation

The plan identifies permanent rest and the optional zero-speed second of a straight uphill reversal on the film clock. An integrated transverse plan supplies its moving Hermite intervals in elapsed seconds with documented state and derivative order.

## @evidence contracts/development/design.md#principled-representation

The reversal time is distinct from permanent rest. The plan supplies it when straight uphill travel reaches zero in the requested window and the force continues downhill. The inherited reader holds the endpoints without changing the reported physical event. The interval reader supplies actual moving rates at the knots, including at those held endpoints.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Consumers receive the solved event second on the existing slide plan. A consumer that builds its own prepared position channel can read the retained transverse interval data. The Engine keeps ownership of acceleration, integration and segment selection. The interval reader returns copies.

# src/physics/AutoMovieEnginePhysicalProp.ts#AutoMovieEnginePhysicalProp.slide

## @evidence contracts/development/common.md#meaningful-documentation

The operation documents its release, plane and clock inputs, the held endpoints, the retained transverse intervals, Coulomb branches and refusal bounds.

## @evidence contracts/development/implementation.md#principled-implementation

The normal presses the prop into the plane. Gravity and Coulomb resistance set the straight slide's constant acceleration on each side of zero speed. For straight uphill travel that turns within the requested window, initial speed divided by braking acceleration supplies the exact reversal time. A transverse slide uses the existing prepared trajectory, and a permanent stop remains a separate outcome.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation computes the plane, force and slide coefficients once. Aligned travel needs only the closed-form segments. The downhill reversal follows from the same prepared forces without searching the sampled path. The plan holds the endpoints and samples the prepared segment by time. The optional transverse reader borrows the integration's interval selector and copies only the interval requested.
