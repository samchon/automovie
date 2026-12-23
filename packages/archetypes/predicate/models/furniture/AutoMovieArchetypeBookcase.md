# src/models/furniture/AutoMovieArchetypeBookcase.ts#AutoMovieArchetypeBookcase.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two sides, a back, a plinth, a roof and one shelf are declared, and the shelf is repeated five times from the plinth's top up. Each copy brings its own place to stand books on.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The five levels are an even course between the plinth and the roof, so the compiler spaces them. Board widths are the case's less its two panels, whose thickness, like the plinth's height and the count of shelves, is an authored constant of this one product.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The furniture cases find the lowest shelf on the plinth, equal bays up to the roof, and every shelf between the two sides.

- satisfied: true
