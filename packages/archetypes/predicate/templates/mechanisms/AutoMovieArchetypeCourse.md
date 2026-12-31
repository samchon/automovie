# src/templates/mechanisms/AutoMovieArchetypeCourse.ts#AutoMovieArchetypeCourse.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/declareCoursePart.ts#declareCoursePart`, which attaches the authored course and optional travel to the member use, creates an origin frame, maps published names to per-copy course refs, forwards optional `draw` and `ground` declarations unchanged, and emits one `AutoMovieArchetypePart.assemble` declaration with an optional rig channel. Course geometry, travel limits, member placement, copying, mass and faults pass unchanged; the helper performs no placement, count, spacing, travel or clearance calculation. The compiler and geometry owners evaluate copies, travel, publications and findings. Optional travel, `draw`, `ground` fields and empty publication maps are omitted when absent.

- satisfied: true
