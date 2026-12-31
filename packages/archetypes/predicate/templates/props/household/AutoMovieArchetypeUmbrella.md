# src/templates/props/household/AutoMovieArchetypeUmbrella.ts#AutoMovieArchetypeUmbrella.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/umbrella/declareUmbrellaPart.ts#declareUmbrellaPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeBar`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It declares handle, shaft, cap, optional ferrule, sliding `runner` carrying `stretcherMount${i}` collar ports, hinged ribs coupled through `AutoMovieArchetypeCoupling.follow` (`rib${i}Follows`), hinged stretchers mounted on `runner` collar ports and coupled as followers of `runner` (`stretcher${i}Follows`, `stretcherAngle = acos(stretcherDrop / rod)`), and drawn-only open canopy gores, with `draw.limits` for `ribs`, `length`, `canopy` and `gripDiameter` and zero rib or stretcher members emitted for invalid counts.

- satisfied: true
