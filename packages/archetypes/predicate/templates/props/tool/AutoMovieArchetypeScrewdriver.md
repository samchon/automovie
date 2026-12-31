# src/templates/props/tool/AutoMovieArchetypeScrewdriver.ts#AutoMovieArchetypeScrewdriver.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/screwdriver/declareScrewdriverPart.ts#declareScrewdriverPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned` and `AutoMovieArchetypeUnits`. It declares a turned handle and shank on a root frame, accepts a supplied handle under a base-mount slot, and exposes grip and axial face sites through `Contact`. Shank profile, length and contact positions are symbolic `Measure` expressions; Geometry builds the solids and sites while the compiler resolves values and reports invalid dimensions. Written cases `src/templates/props/tool/AutoMovieArchetypeScrewdriver.test.ts#screwdriver stands on its butt with grip and axial face` and `#screwdriver follows a longer shank and reports faulty sizes` cover mass, bounds, contacts, varied shank length and faults and are unexecuted here.

- satisfied: true
