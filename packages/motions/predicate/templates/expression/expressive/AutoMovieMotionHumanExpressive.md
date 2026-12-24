# src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.fingerspell

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.sequence` with a key for each letter, and a `Reach.arm` that brings the hand to its place where one is given, over a base that requires a free hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The digits and the seconds of each letter, the place, the approach and the return are parameters. The place is stated in the speller's own shoulder widths and forearms, and `SPELLING` is an authored choice an author can replace. The last letter is held for its own seconds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `expressive-fingerspell` asks for three letters in order, for the angles of two fingers in each of them, for a last shape that holds, for a wrist that keeps its place within a film site from the first letter to the last and for a palm ahead of the shoulder and to the reader. Tests beside the file ask for refusals of coincident keys and of an occupied hand. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.mimeWall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.openPalmReturn` to a frame in the world, over a base that requires a free hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the frame and the three lengths are parameters. No support is taken at the wall.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `expressive-mime-wall-left` and `-right` ask for the palm at the point of the wall during the whole hold and for a wrist that travels there and back. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.coinVanishReveal

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.sequence` that opens the empty hand and holds it open, and a `Reach.arm` for each hand that has a place. The base requires the coin in the other hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The digits of the open hand, the coin, both places and all lengths are parameters. The fingers of the coin's hand keep the grip the author entered. `EMPTY_HAND` and `COIN_REVEAL` are authored choices.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `expressive-coin-vanish` asks for an open palm to the audience, for the coin in its grip throughout and for a coin that does not move while the empty hand is looked at. `expressive-coin-vanish-reveal` asks for the coin above the chest while it is shown and for the empty hand down by then. No promise reads what a camera sees, so neither asks whether the coin shows between the fingers. The test beside the file asks for a grip on the coin that lasts and for refusals of a missing or misplaced coin. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
