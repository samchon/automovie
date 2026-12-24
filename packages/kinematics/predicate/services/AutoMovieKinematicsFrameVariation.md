# src/services/AutoMovieKinematicsFrameVariation.ts#AutoMovieKinematicsFrameVariation.bound

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves of the coordinates and roots, the lengths between the joints of the rig, and the relation that a held body hangs on decide the bounds. The path runs through `boundFrameVariation`, `frameWay`, `wayRates`, `linkRates`, `rootStretch`, `rootMiddle`, `piecesDuring`, `shiftRates`, `turnVariation`, `attitudeVariation`, `curveVariation`, `curveStretch`, `multiplyVariation` and `leastWorkFinding` in `src/internal/least-work`, and through the vectors, quaternions and cubic pieces of `@automovie/geometry`. They read how a coordinate acts, and no name.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The method is a majorant of the product rule, derived by hand. A frame is a product of turns and shifts. Each factor has a bound of its value and of its first four rates, and the product rule with positive signs bounds the whole. A turn is the exponential of a skew matrix, whose derivatives by Duhamel's integral are at most the product of the changes, so the chain rule of the exponential gives its row. The four numbers of an attitude are divided by their length, and both rows of that quotient follow from the product rule solved for the unit numbers. Every cubic is bounded exactly from its turning points.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| `2^-40`, added share of each bound | above the rounding of the additions and products along ways of hundreds of links, each `2^-53` of its result | 1 | every length and speed, because it is a share |

Where the four numbers of an attitude could pass through 0 within the interval, no rate has a bound and the answer is infinite. A shorter interval may have one.

Missing: the first rate of frames that a mass, a midpoint, an aim, a nearest point or a loose part decides. They are refused as `unsupported` in `frameWay`.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsFrameVariation.test.ts` moves every coordinate of a machine, of a body on two legs and of one on four legs alone, at a steady speed, and expects the closed form of the circle and of the line in all four rates. It expects that a turning frame sees another body by their distance, 0 and 500 metres from the origin, that what moves both frames together adds nothing, and that a driven chain stays within a fifth above its true speed. A knot inside the interval is refused because the curve has another cubic behind it, and a body whose place nobody states has no rate at all.

The cases on one moving coordinate passed in a plain Node process on 2026-12-24, the machine with a rest value inside its range. The two cases on the driven chain wait for the reading of a staging. In the same process, 60 random pairs of chains with turns, slides and balls, free or held by each other, were differentiated numerically at ten seconds each. No rate was above its bound. The greatest share of a bound that was reached is 0.88, 0.62, 0.54 and 0.45 for the four rates of a place, and 0.97, 0.70, 0.59 and 0.56 for those of the axes. The suite itself runs in CI.

- satisfied: false
