# src/templates/props/AutoMovieArchetypeMakeupItem.ts#AutoMovieArchetypeMakeupItem.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` dispatches `makeupBrush`, `mascaraTube` and `mascaraWand` to `src/internal/templates/makeupitem/declareMakeupItemPart.ts#declareMakeupItemPart`. Brush and wand compose turned handles/ferrules/caps and oval-taper bristle heads via public `AutoMovieArchetypeFrame.part` (and `AutoMovieArchetypeFlex.from` when `give` is stated for bending under `lean`), with optional decal coat and look channels (`powder`, `mascara`). Tube composes turned bottom, body, shoulder and neck with optional `AutoMovieArchetypeFilling.part` (`filling` control). All offsets use symbolic `AutoMovieArchetypeMeasure` expressions, matter uses `AutoMovieArchetypeMatter`, and no legacy model or private helper is imported. The compiler and engine evaluate solids, flex bends, fillings, look channels, matter and sites.

- satisfied: true
