# src/models/props/household/AutoMovieArchetypeServingTray.ts#AutoMovieArchetypeServingTray.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An open tray is a floor and four walls. Two end walls take a hooked hand each, a flat palm can carry the floor from below, and a socket marks where the load stands. Balancing a loaded tray is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The clear inside is the outside less the walls, stated as a difference. Relations between wall, floor and rim are constraints that the compiler checks.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The carrier cases span the authored length, width and height. The tray tests refuse missing measurements and walls that leave no room.

- satisfied: true
