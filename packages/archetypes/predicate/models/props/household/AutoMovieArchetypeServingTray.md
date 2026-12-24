# src/models/props/household/AutoMovieArchetypeServingTray.ts#AutoMovieArchetypeServingTray.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An open tray is a floor and four walls. Two end walls take a hooked hand each, a flat palm can carry the floor from below, and a socket marks where the load stands. Balancing a loaded tray is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The clear inside is the outside less the walls, stated as a difference. No inequality is written for it: the compiler reports a tray whose walls leave no inside.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The carrier cases span a read tray's and an author's own length, width and height and read the places of palm, load and hand. The tray tests report missing measurements and walls that leave no room. The author's own tray is written and has not run; the repair is its first run in CI.

- satisfied: false
