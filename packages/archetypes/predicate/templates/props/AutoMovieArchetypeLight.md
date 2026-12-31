# src/templates/props/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` dispatches each authored light kind to its public template: candle to `AutoMovieArchetypeCandle.part`, fire torch to `AutoMovieArchetypeFireTorch.part`, pendant to `AutoMovieArchetypePendantLamp.part`, table and floor lamps to `AutoMovieArchetypeStandingLamp.part`, and lantern to `AutoMovieArchetypeLantern.part`. Authored dimensions, mass and colours are forwarded without evaluation, conversion, repair or local geometry; the only local logic selects numeric authored values against public reference defaults and chooses the matching public producer. The compiler and engine evaluate every returned declaration, and no legacy model or private helper is imported.

- satisfied: true
