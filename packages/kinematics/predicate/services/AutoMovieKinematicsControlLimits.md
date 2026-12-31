# src/services/AutoMovieKinematicsControlLimits.ts#AutoMovieKinematicsControlLimits.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[check](../../src/services/AutoMovieKinematicsControlLimits.ts) delegates to [exclusiveControls](../../src/internal/staged-motion/exclusiveControls.ts), which counts the active members of each limit over played scalar curves. A member is any control that the caller can name, so no gate, action or rig has a branch of its own. Reading played motion belongs here, and nothing is solved for a motion. The [Compiler](../../../compiler/src/internal/session/part-model/evaluateSpaceControlLimits.ts) maps the declared members to curves and writes a `conflict` for each breach and a `reference` for each member that it cannot name.

[The controls](../../src/internal/staged-motion/exclusiveControls.test.ts) state the rule for two airlock gates in `reports two gates open at once` and for three levers of a signal box in `finds continuous cubic crossings between knots, checks multi-lever limits, and reports unresolved controls`. [The consumer case](../../../compiler/src/AutoMovieCompilerStaging.test.ts) is `checks root limits across staged door intervals`. None of them has run on this source. Review and CI are still to come.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. No limit means no read. One member shared by several limits is read once. `does zero work without limits and scales linearly while caching shared controls` expects 5 and 9 reads for 4 and 8 limits.
- Direct calculation: reviewed and applied. Constants, holds and pieces that lie wholly inside or outside a range are decided from their bounds without a root.
- Solving: reviewed and applied. The unknown is the second at which a cubic reaches an end of the range. Only a piece that meets that end asks Geometry for the roots, one level at a time. Nothing is simulated or sampled.
- Decomposition: reviewed and applied. Members do not depend on each other. Each gives its own active intervals and instants, and one ordered sweep per limit counts them. `counts slot visits across disjoint pulses` bounds the visits by eight for each member.
- Bounds: reviewed and applied. The cubic range over the asked part of a piece rejects or accepts it whole. Only the passes that the window meets are visited.
- Simplification: reviewed and applied. `AutoMovieGeometryMath.polynomialUnitRoots` takes the piece over the least power of two that holds it, so each power counts by what it adds there and the scaling rounds nothing. Passes that do not rise share the roots of a piece and level, so many equal passes need one solve and not one each. The intervals of each pass are still written one by one, because each is an interval of its own.
- Approximation: reviewed and applied. Two readings of one instant can differ by twelve units of roundoff of the greatest second and the longest piece together. `instantWidth` takes sixteen, and its comment derives them. Instants closer than that count as one. Beyond it nothing is fitted: a value at a knot is read by the rule of playback and compared without an allowance. A control that is active for less than that width between two knots can be left out, and one that touches an end within the rounding of its value can be told either way.

Three cases are missing: a long piece with a small cubic coefficient, two touches at one instant in a window that begins after two hours, and a curve with many equal passes that counts its roots.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call holds the curves and the roots that it read, and nothing remains after it. The Compiler hands over the curves of the written motion, so no curve is built again. There is no global cache or `WeakMap`, no curve is changed and playback never calls it. An edit therefore has nothing to invalidate, and undoing it gives the first answer again from the same inputs.

`reports two gates open at once` compares the coefficients before and after. `checks root limits across staged door intervals` edits a limit, an angle and a member and compares the restored finding with the first. Neither has run on this source.

- satisfied: true
