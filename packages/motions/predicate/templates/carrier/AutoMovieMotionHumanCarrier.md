# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.approachCart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` walks to the station and one grip per hand closes on the cart's handles after the last footfall.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Station, steps and reach time are given, and the walk lasts as long as its operation. The sites `leftHandle` and `rightHandle` are used when the author names none.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case walks up to a cart, and the test beside the file only asks the compiler to refuse a cart that is not staged. A case has to ask for both hands on the handles at `handlesOn` with the feet at the station.

# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One grip per hand on the moving handles, over the base already entered.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The duration and the transition are given, and the held time is what the split leaves of them. The arms' following of the handles is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it, and beside the file only an unstaged cart is refused. A case has to ask for both hands on the handles from `handlesOn` to `handlesOff` while the cart moves.

# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.pushCart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` and a `Custody.push` share one clock, through the private `transport` it has in common with `push`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Without a floor mark the walker's target is a kept relation to the cart, resolved by the compiler at the cart's arrival. Resistance, steps and settling are given, and no settling is asked for when none is written.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case pushes a cart. The test beside the file reads the declaration only: a retained push keeps the walker's offset and has no release. A case has to ask for hands on the handles and a cart at its arrival.

# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.push

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walk and the push of `pushCart` with a floor mark for the walker and either direction.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both arrivals are the author's marks. A pull keeps the entry facing and a push faces the path, which is what the two words mean.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it, and beside the file only an unstaged cart is refused. A case has to push and pull, and ask for both bodies at their marks at `stop`.
