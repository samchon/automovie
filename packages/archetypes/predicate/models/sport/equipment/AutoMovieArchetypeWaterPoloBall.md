# src/models/sport/equipment/AutoMovieArchetypeWaterPoloBall.ts#AutoMovieArchetypeWaterPoloBall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This ball is a sphere about the origin rather than on the ground, because it is played afloat. It is a thin shell, as an inflated ball is. Floating is left to the scene's water and the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rule measures round the ball, so the declaration divides that circumference by two pi to name a radius. No other figure is derived.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases find the ball centred, graspable across its width and one radius high at the top. Its circumference and mass are checked against the rule for several seeds.

- satisfied: true
