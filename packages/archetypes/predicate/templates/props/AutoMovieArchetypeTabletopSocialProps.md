# src/templates/props/AutoMovieArchetypeTabletopSocialProps.ts#AutoMovieArchetypeTabletopSocialProps.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`src/internal/templates/tabletopsocialprops/declareTabletopSocialPropsPart.ts#declareTabletopSocialPropsPart` emits only the back colour on a `singleCard` block. A different `margin` or `colors.face` has no effect. Archetypes must declare the face and its inset back print separately. The counted hand and deck also omit these fields.

- satisfied: false

# src/templates/props/AutoMovieArchetypeTabletopSocialProps.ts#AutoMovieArchetypeTabletopSocialProps.deckOfCards

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`src/internal/templates/tabletopsocialprops/declareTabletopSocialPropsPart.ts#declareDeckOfCardsPart` calls `make` twice for two identical cards and drops `margin` and `colors.face` in the `singleCard` branch. Archetypes must declare one printed card per nonempty deck and give each model its own use.

- satisfied: false
