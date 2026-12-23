# src/models/props/household/AutoMovieArchetypeTabletopSocialProps.ts#AutoMovieArchetypeTabletopSocialProps.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Cards are declared one by one, so a deck can be cut on a slider and fanned by hinges that each follow the top card by their share. A player's hand opens the same way to both sides of its middle and keeps every card it has. The matchbox slides its filled tray out of the sleeve, a match is a stick with a head, and the chess clock presses two buttons.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The number of cards or matches only sets how often a part is written and what share each follows. Card faces are blank, the clock's displays show a drawn 5:00 that never runs, and pressing one button does not raise the other. Nothing in `createMatchbox.ts` states that the matches lie inside the tray and the drawn tray stays in its sleeve, so a match longer than the box is accepted. The repair is a declared relation that keeps parts clear of one another, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeTabletopSocialProps.test.ts` builds each prop from its reference layout, refuses another prop's dimension and refuses a button that would sink into the clock's case.
