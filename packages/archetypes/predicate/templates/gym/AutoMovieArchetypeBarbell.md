# src/templates/gym/AutoMovieArchetypeBarbell.ts#AutoMovieArchetypeBarbell.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/gym-apparatus/gym-parts/declareBarbellPart.ts#declareBarbellPart`. For each IWF kind, stated dimensions and masses override the published values in `BARBELL_BANDS`, the mounting dimensions in `BARBELL_RULE` and the shaft estimate in `SHAFT_KG`. Stated colors override `BARBELL_COLORS`. The helper expresses each sleeve’s length and mass as half the remainder after the shaft. It calls `AutoMovieArchetypeSleeve.part` with each side’s plates, fit specification and clearance, then `AutoMovieArchetypeSleeve.bar` with both sleeves and the shaft. Geometry and Physics evaluate fit, rotation and mass.

- satisfied: true
