# src/services/AutoMovieKinematicsConditionJudging.ts#AutoMovieKinematicsConditionJudging.judge

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

A predicate, its tolerances and its times come from the declaration, and its measures from the motion. Nothing else decides the result. A search of every file in `condition-judging` found no name of an action, a body part, an animal or a prop. The measures come from `motion-measuring`, which the statement of `AutoMovieKinematicsMotionMeasuring` describes.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Parts are joined by the logic of three values: true, false and not known. Each measure is enclosed over a span, and a span that is not decided is halved. Time is passed over only where the predicate is proven false, so the first moment is never told late. A span as short as the tolerance of time ends the halving.

- The tolerance of time is that of the staging, in seconds, and the tolerance of a measure is that of the predicate, in its own unit.
- The nearest miss is told within a quarter of the tolerance of its measure.
- A measure that cannot be read leaves the window `untested` with what is missing.

Missing: the source that was read for the search, with its revision.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsConditionJudging.test.ts` judges the angle of a hinge that follows a known parabola. The seconds at which it passes a bound are the roots of a quadratic. It tests a value that is only just reached, one that is not, and a part that is not known in `all` and in `any`.

Missing: a second unrelated rig, touches, fall and choices. The tests that exist were not run.

- satisfied: false
