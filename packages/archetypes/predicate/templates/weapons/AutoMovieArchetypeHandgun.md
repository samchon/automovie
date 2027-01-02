# src/templates/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHandgun.part` delegates to `src/internal/templates/weapons/declareHandgunPart.ts#declareHandgunPart` via `selectHandgunPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeOutline`, `AutoMovieArchetypePart` and `AutoMovieArchetypeUnits`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Revolver height, hammer travel and sear notch fractions use symbolic `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeUnits.INCH` expressions, and the six chamber stations use authored degree angles with symbolic `sin`/`cos` coordinates, leaving evaluation to `@automovie/compiler`, `@automovie/geometry`, `@automovie/kinematics` and `@automovie/physics`; Motions retains animation timing and paths.

- satisfied: true
