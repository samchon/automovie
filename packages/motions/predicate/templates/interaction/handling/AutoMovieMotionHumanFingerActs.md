# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.sequence` of thumb contacts for each typing hand. A held screen adds a wrist that follows it and an optional move of the screen.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each tap states its key, its lifted place and its seconds. With a held screen the side of the first tap types, which the template states.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for a refusal of a screen that is not staged. A case has to ask for each thumb on its key at its instant.

# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `gripDrive` at the edge of the page that swings it about the book's hinge.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The book, the side, the angle and the three lengths are parameters. The site `page-edge` is the one the description names.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `finger-turn-page-right` and `-left` ask for the pinch at the edge at `pageHeld`, for a grip until `pageTurned` and for an empty hand at the end. The angle of the leaf is not asked in them.

# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.dealCard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` of the pinched card on its mark.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The card, the side, the mark, both straight distances and the three lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `finger-deal-card` asks for a card within 1 centimetre of its mark at `cardLanded` and at the end, for a grip at the landing and for an empty hand at the end.

# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The composition of `dealCard` for one note or coin, with its own names for the instants.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `dealCard`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `finger-count-money` asks of a banknote what `finger-deal-card` asks of a card. A pile of several notes is not played.

# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.regrip` over the whole action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The prop, the side, the move and the seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `finger-regrasp-twist` asks for a grip on the pen until `regrasped`. The angle of the twist is asked by the test beside the file.
