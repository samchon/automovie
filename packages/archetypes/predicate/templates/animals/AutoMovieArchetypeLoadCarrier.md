# src/templates/animals/AutoMovieArchetypeLoadCarrier.ts#AutoMovieArchetypeLoadCarrier.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeLoadCarrier.part` forwards its arguments to `src/internal/templates/equid/part-templates/declareLoadMountPart.ts#declareLoadMountPart`. The public call in `src/internal/templates/animal-mounts/attachLoadMount.ts#attachLoadMount` uses this operation directly. The pad exposes both mount ports even when empty. Each supplied side keeps its part use, fixed joint, grip and outer port. Geometry evaluates clearance and fits. The optional total mass goes to the compiler unchanged.

- satisfied: true
