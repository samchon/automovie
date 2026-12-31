# src/templates/sport/field/AutoMovieArchetypeCricketWicket.ts#AutoMovieArchetypeCricketWicket.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareCricketWicketPart.ts#declareCricketWicketPart`. The helper binds `height`, `width`, `diameter`, `buried`, `groove`, `grooveWidth`, `crown`, `mass` and (when `bails !== false`) `barrelLength`, `barrelDiameter`, `longSpigot`, `shortSpigot` and `spigotDiameter` under a native `IAutoMovieModelDraw` (`cricketWicket`) declaring the `footRun`, `topRun`, `grooveFoot` and `grooveTop` laws. It builds three vertical stump tubes (`SPORT_FIELD_DRAWINGS.stump`) each topped by grooved `Front`/`Back` `loft` arcs, plus optional turned bail barrel struts (`SPORT_FIELD_DRAWINGS.bail`) and asymmetric spigot struts (`SPORT_FIELD_DRAWINGS.bar`) via `src/internal/templates/sport-field/buildAssembly.ts#buildAssembly`, with `AutoMovieArchetypeLocalFrame.mirrorSides` across X and `AutoMovieArchetypeContact.point` sites. When `bails !== false`, it declares `leftBailOff` and `rightBailOff` `fragments` and forwards `dislodge` as `flight.outcome.fracture`. All law evaluation, loft/strut geometry, fracture handling, mass allocation and findings remain with the compiler and its geometry and physics owners.

- satisfied: true
