# src/services/AutoMovieKinematicsFrameVariation.ts#AutoMovieKinematicsFrameVariation.bound

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves of the coordinates and roots, the lengths between the joints of the rig, the relation that a held body hangs on, the masses of the links and the rule of a derived frame decide the bounds. The path begins in `boundFrameVariation` in `src/internal/least-work`.

- `frameLeaves` and `sharedLinks` find what the frame rests on and what both frames have in common, and `viewOrigin` where they are seen from.
- `frameRates` bounds a frame by its rule, through `wayRates`, `massRates`, `massCentres`, `betweenRates`, `aimedRates` and `placeMiddle`.
- `frameWay`, `linkRates`, `rootStretch`, `rootMiddle`, `piecesDuring`, `shiftRates`, `turnVariation`, `attitudeVariation`, `curveVariation` and `curveStretch` bound the steps of one chain.
- `viewRates` and `multiplyVariation` put the bounds together.

It uses the shared `massGroup` of `src/internal/frame-reading` and the vectors, quaternions and cubic pieces of `@automovie/geometry`. They read how a coordinate acts, and no name.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The method is a majorant of the product rule, derived by hand. A frame is a product of turns and shifts. Each factor has a bound of its value and of its first four rates, and the product rule with positive signs bounds the whole. A turn is the exponential of a skew matrix, whose derivatives by Duhamel's integral are at most the product of the changes, so the chain rule of the exponential gives its row. The four numbers of an attitude are divided by their length, and both rows of that quotient follow from the product rule solved for the unit numbers. Every cubic is bounded exactly from its turning points.

A common mass is the mean of the centres of its links, so the mean of their bounds bounds it.

A frame that a target turns, and one between others, have a bound of their first rate alone. The direction to a target turns by at most the speed of both origins against each other over their distance. The mean of attitudes turns by the inverse of `K(sum(w B))`, with `B` the turn from the mean to a member and `K(B) = trace(B) 1 - B`. Distance and angle are read half way and change from there by no more than the speeds allow. All of this was derived by hand.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| `2^-40`, added share of each bound | above the rounding of the additions and products along ways of hundreds of links, each `2^-53` of its result | 1 | every length and speed, because it is a share |

Where the four numbers of an attitude could pass through 0 within the interval, where a target could come to the frame that looks at it, and where the mean of attitudes could lose its direction, no rate has a bound and the answer is infinite. A shorter interval may have one.

Missing: the first rate of a frame that a nearest point on a surface or a loose part decides. Both are refused as `unsupported`.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsFrameVariation.test.ts` moves every coordinate of a machine, of a body on two legs and of one on four legs alone, at a steady speed, and expects the closed form of the circle and of the line in all four rates.

- A turning frame sees another body by their distance, 0 and 500 metres from the origin, and what moves both frames together adds nothing.
- A driven chain stays within a fifth above its true speed.
- A common mass moves by the share of what moves in it, and a mean of frames by their shares.
- A frame that looks at another one turns no slower than its target passes.
- A frame that stays where it was does not move.

A knot inside the interval is refused because the curve has another cubic behind it, and a body whose place nobody states has no rate at all.

The cases on one moving coordinate passed in a plain Node process on 2026-12-24, the machine with a rest value inside its range. In the same process, 60 random pairs of chains with turns, slides and balls, free or held by each other, were differentiated numerically at ten seconds each. No rate was above its bound. The greatest share of a bound that was reached is 0.88, 0.62, 0.54 and 0.45 for the four rates of a place, and 0.97, 0.70, 0.59 and 0.56 for those of the axes.

The cases on the driven chain, on the common mass, on the mean and on the aim have not run, and no random trial was made of those rules. No case has a target or a member that is held by another body. The suite itself has not run.

- satisfied: false
