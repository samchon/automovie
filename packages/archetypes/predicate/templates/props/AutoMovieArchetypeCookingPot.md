# src/templates/props/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` supplies `lid` as the factory for `lid: true` in `src/internal/templates/cookingpot/declareCookingPotPart.ts#declareCookingPotPart`. That path inherits the locally computed knob factor in `declarePotLidPart`. Archetypes must pass the two factors separately to the measure primitive.

- satisfied: false

# src/templates/props/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.lid

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`src/internal/templates/cookingpot/declareCookingPotPart.ts#declarePotLidPart` evaluates `0.5 * build.knob.neck` before declaring the stem radius for every lid. Archetypes must express this factor symbolically and share the lip bore between both stations.

- satisfied: false
