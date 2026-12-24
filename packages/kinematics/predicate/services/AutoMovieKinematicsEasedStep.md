# src/services/AutoMovieKinematicsEasedStep.ts#AutoMovieKinematicsEasedStep.shape

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

Two numbers decide the result: the share at which the step is fastest, and the share or the product at which its target is met. The caller takes both from the declaration. The path runs through `shapeEasedStep`, `easedStep`, `easedThirds`, `readEasedStep`, `easedProduct`, `easedShare` and `timesFinding` in `src/internal/path-timing`, and through the search for a minimum and the bisection of `AutoMovieGeometryMath`. None of them reads a rig or a name.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The cost is the squared change of acceleration over the whole movement, by Flash and Hogan (Journal of Neuroscience 5(7), 1985), whose abstract was read. The step has three pieces of a constant third derivative. Rest at both ends, the stated peak and the length 1 leave its first bend free, and the bend with the least cost is taken by Brent's search. The third derivatives follow from the four conditions by hand.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 1e-9, width of the search for the bend | the shape alone depends on it, and the step keeps its peak and its ends at any width | share of the time | every length and duration, because both are 1 here |
| 1e-15, width of the search for a share | a few steps of a double below 1 | share of the time | the same |
| 3, bound of the product | the degree of the first piece, a pure cube | 1 | every peak |

The search for the minimum ends after 64 readings at most and gives the best bend that it read, which is a valid step too. The bisection ends at its width. A product below 0 or of 3 and more is refused as `missed`.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsEasedStep.test.ts` varies the peak from one third to two thirds and integrates the three pieces again. It expects a step of 1 with speed and acceleration 0 at both ends, the greatest speed at the stated share, no speed below 0, a mirrored step for a mirrored peak, and one share for each product. With the peak half way it expects the published curve of least change of acceleration within 0.005 of the way. The refused product is impossible: a movement that begins at rest and only goes forward is a pure cube at first, and there the product is 3 at most. All cases passed in a plain Node process on 2026-12-24. The suite itself runs in CI.

- satisfied: true
