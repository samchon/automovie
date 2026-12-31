# src/templates/props/AutoMovieArchetypePetBowl.ts#AutoMovieArchetypePetBowl.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored kind, dimensions, colours, mass, fill, squeeze, sheet and stream options to `src/internal/templates/petbowl/declarePetBowlPart.ts#declarePetBowlPart`. The helper composes public `AutoMovieArchetypeTurned.vessel`, `AutoMovieArchetypeBar.between` and `AutoMovieArchetypeBlock.part` leaves, using symbolic `AutoMovieArchetypeMeasure` expressions for radii, levels, handle and bag placements. `AutoMovieArchetypeMatter` carries shared or weighed material mass or authored/symbolic measured mass; authored squeeze and sheet yields pass unchanged. Explicit rig channels declare `filling` and optional `pouring`, and public rig joins and refs expose the named ports and sites. No geometry, mass, clearance or placement is solved locally; defaults are copied data with no legacy model or private helper import. The compiler and engine evaluate the emitted solids, channels, joins, yields and sites.

- satisfied: true
