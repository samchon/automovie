# src/models/props/household/AutoMovieArchetypeTabletopSocialProps.ts#AutoMovieArchetypeTabletopSocialProps.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Cards are declared one by one, so a deck can be cut on a slider and fanned by hinges that each follow the top card by their share. A player's hand opens the same way to both sides of its middle and keeps every card it has. The matchbox slides its filled tray out of the sleeve, a match is a stick with a head, and the chess clock presses two buttons.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The number of cards or matches only sets how often a part is written and what share each follows. Card faces are blank, the clock's displays show a drawn 5:00 that never runs, and pressing one button does not raise the other.

`createMatchbox.ts` refuses matches that do not lie inside the tray and a tray drawn out of its sleeve, by four sums over its own walls and gaps. They are particular to this box. The repair is a general check in the compiler that a part stays inside another over a joint's travel; the sums stay until it refuses the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeTabletopSocialProps.test.ts` builds each prop from its reference layout, refuses another prop's dimension and refuses a button that would sink into the clock's case.

- satisfied: false
