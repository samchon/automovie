# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.sequence` of thumb contacts for each typing hand. A held screen adds a wrist that follows it and an optional move of the screen.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each tap states its key, its lifted place and its seconds. With a held screen the side of the first tap types, which the template states.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `finger-text-reply` checks the thumb's pad on each of three keys through its tap, off the glass by the asked height after it, and a phone that stays in the other hand. `finger-text-screen-raised` asks the same of a phone that goes up and nearer by the asked metres while it is typed on. `finger-text-two-thumbs` checks both thumbs by turns on a phone in a holder, each off the glass while the other is down. The test beside the file checks the refusal of a screen that is not staged. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `gripDrive` at the edge of the page that swings it about the book's hinge.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The book, the side, the angle and the three lengths are parameters. The site `page-edge` is the one the description names.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `finger-turn-page-right` and `-left` check the pinch at the edge at `pageHeld`, a grip until `pageTurned`, an edge that has gone the chord of the asked angle, a leaf that stays where it was let go and an empty hand at the end. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.dealCard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.place` of the pinched card on its mark.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The card, the side, the mark, both straight distances and the three lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `finger-deal-card` asks for a card within 1 centimetre of its mark at `cardLanded` and at the end, for a grip at the landing and for an empty hand at the end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The composition of `dealCard` for one note or coin, with its own names for the instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `dealCard`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `finger-count-money` asks of a banknote what `finger-deal-card` asks of a card. `finger-count-money-pile` lays a second note on the first, and checks that it lies there and that the first has stayed. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.regrip` over the whole action.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The prop, the side, the move and the seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `finger-regrasp-twist` checks a grip on the pen until `regrasped`, a point that stays and a palm that has gone round the pen. The test beside the file checks the angle of the twist. `finger-regrasp-shift` checks a phone held by one grip at the start and by the other at the end in a hand that stays, `-roll` a dowel that crosses a still hand and is never let go, `-stow` a pen in the palm with the thumb, index and middle finger off it, and `-pass` a phone that at least one hand holds throughout and the left one alone at the end. That the dowel rolls and does not slide is not checked. Unproven: they are written, not run, and the compiler solves the twist alone. Repair: the attachment between two frames that the `@todo` of the four moves names, then run them.

- satisfied: false
