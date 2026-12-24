# src/models/props/household/AutoMovieArchetypeTabletopSocialProps.ts#AutoMovieArchetypeTabletopSocialProps.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Cards are declared one by one, so a deck can be cut on a slider and fanned by hinges that each follow the top card by their share. A player's hand opens the same way to both sides of its middle and keeps every card it has, and a single card is a model with the places a neighbour or a finger needs. The matchbox slides its filled tray out of the sleeve, a match is a stick with a head, and the chess clock presses two buttons.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The number of cards or matches only sets how often a part is written and what share each follows. Every other measure is a dimension of the prop, down to a card's margin, the tray's play and the striking strip. Card faces are blank, the clock's displays show a drawn 5:00 that never runs, and pressing one button does not raise the other.

What is hidden: `createMatchbox.ts` reports matches that do not lie inside the tray and a tray drawn out of its sleeve by four sums over its own walls and gaps, and `createChessClock.ts` keeps displays and buttons on its case by five more. The repair is a general check in the compiler that a part stays inside another, at rest and over a joint's travel; the sums stay until it reports the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Every prop is built in two layouts, the reference and an author's own: a deck cut and fanned, a hand opened to both sides, a box drawn, a card, a match and a clock with a button down. Each promise is read as a distance, a turn or a gap. A dimension of another prop and every size without room are reported, each for its own reason.

What is unproven: `tabletopSocialPropsCases.ts` has not run since the second layouts and the single card came in; a run that passes repairs this section.

- satisfied: false

# src/models/props/household/AutoMovieArchetypeTabletopSocialProps.ts#AutoMovieArchetypeTabletopSocialProps.createDeckOfCards

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A deck is a list of equal single cards, each a model of its own with an id of its own. Nothing joins them, so a hand holds a packet, fans it and takes one card, and the scene says how they lie: each card has places under and over its middle and its fanning corner for the next one.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The function counts the cards and numbers their ids. The mass is one card's, so nothing is divided, and no stack height is worked out: the author sets one card on another by their sites.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test asks for three cards with three ids that all compile and for an empty list from an empty deck. A case takes the third card of a deck and measures it as the single card is measured.

What is unproven: neither has run yet; a run that passes repairs this section.

- satisfied: false
