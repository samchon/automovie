# src/templates/props/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` dispatches each authored light kind to its public template: candle to `AutoMovieArchetypeCandle.part`, fire torch to `AutoMovieArchetypeFireTorch.part`, pendant to `AutoMovieArchetypePendantLamp.part`, table and floor lamps to `AutoMovieArchetypeStandingLamp.part`, and lantern to `AutoMovieArchetypeLantern.part`. For standing lamps and lanterns, only explicitly supplied numeric fields (plus `size` and `kg` falling back to `mass`) are forwarded so each target template preserves its published defaults, `REFERENCE`, `LANTERN_BANDS` and specimen sizing without overriding them with synthetic fallbacks. The compiler and engine evaluate every returned declaration, and no legacy model or private helper is imported.

- satisfied: true
