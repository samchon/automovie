# src/templates/props/AutoMovieArchetypeSculptingStand.ts#AutoMovieArchetypeSculptingStand.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored measurements, colours and mass to `src/internal/templates/sculptingstand/declareSculptingStandPart.ts#declareSculptingStandPart`. The helper builds three public `AutoMovieArchetypeTurned.solid` leaves (iron base, bored steel column and wooden disc) with symbolic `AutoMovieArchetypeMeasure` expressions, emits local `top` and `edge` sites at their authored symbolic positions, and connects the parts with `AutoMovieArchetypePart.fixed` and an endless `hinge` controlled by `turn`. Shared `AutoMovieArchetypeMatter.shared` materials use the assembly `totalKg`; authored dimensions without a mass emit measured symbolic volume expressions for the compiler to evaluate. All ports, sites and the control are explicit assembly exports. Reference sizes and colours are plain constants; no geometry, mass or placement is evaluated locally and no legacy model or private helper is imported. The compiler and engine evaluate the solids, joins, rotation, mass and contact frames. `src/templates/props/AutoMovieArchetypeSculptingStand.test.ts` covers the reference stand, the turning edge site and authored material weighing. Tests and independent review remain unverified.

- satisfied: true
