# src/services/AutoMovieKinematicsControlLimits.ts#AutoMovieKinematicsControlLimits.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[check](../../src/services/AutoMovieKinematicsControlLimits.ts) delegates to [exclusiveControls](../../src/internal/staged-motion/exclusiveControls.ts), which counts the active members of each limit over played scalar curves. Reading played motion belongs here, and nothing is solved for a motion. The [Compiler](../../../compiler/src/internal/session/part-model/evaluateSpaceControlLimits.ts) maps the declared members to curves and writes a `conflict` for each breach and a `reference` for each member that it cannot name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. No limit means no read. One member shared by several limits is read once.
- Direct calculation: reviewed and applied. Constants, holds and pieces that lie wholly inside or outside a range are decided from their bounds without a root.
- Solving: reviewed and applied. The unknown is the second at which a cubic reaches an end of the range. Only a piece that meets that end asks Geometry for the roots, one level at a time. Nothing is simulated or sampled.
- Decomposition: reviewed and applied. Members do not depend on each other. Each gives its own active intervals and instants, and one ordered sweep per limit counts them.
- Bounds: reviewed and applied. The cubic range over the asked part of a piece rejects or accepts it whole. Only the passes that the window meets are visited.
- Simplification: reviewed and applied. `AutoMovieGeometryMath.polynomialUnitRoots` takes the piece over the least power of two that holds it, so each power counts by what it adds there and the scaling rounds nothing. Passes that do not rise share the roots of a piece and level, so many equal passes need one solve and not one each. The intervals of each pass are still written one by one, because each is an interval of its own.
- Approximation: reviewed and applied. Two readings of one instant can differ by twelve units of roundoff of the greatest second and the longest piece together. `instantWidth` takes sixteen, and its comment derives them. Instants closer than that count as one. Beyond it nothing is fitted: a value at a knot is read by the rule of playback and compared without an allowance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call holds the curves and the roots that it read, and nothing remains after it. The Compiler hands over the curves of the written motion, so no curve is built again. There is no global cache or `WeakMap`, no curve is changed and playback never calls it. An edit therefore has nothing to invalidate, and undoing it gives the first answer again from the same inputs.

`reports two gates open at once` compares the coefficients before and after.

- satisfied: true
