# src/models/props/equipment/AutoMovieArchetypeInfusionStand.ts#AutoMovieArchetypeInfusionStand.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Legs with castors are repeated round a circle under an outer tube, and an inner tube carries a circle of hooks. The declaration gives each castor a swivel and a roll and lets the inner tube slide between its lowest and highest height; the compiler repeats the parts, moves the joints and keeps the hooks off the outer tube.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The base's measured mass is a declared share of the stand's, which the compiler divides over the parts. The slide's two ends are the differences between the drawn height and the stated range, and the hub's height is a sum of the castor, its gap and half a leg.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cases raise and lower the hooks to the ends of their range, roll the turned castors along the floor, build a four-legged stand of own sizes and report a height outside the range, an inner tube wider than the outer one, a base heavier than the stand and hooks sunk into the tube. They are written and not run.

- satisfied: false
