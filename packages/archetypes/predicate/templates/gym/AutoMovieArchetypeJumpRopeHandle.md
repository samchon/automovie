# src/templates/gym/AutoMovieArchetypeJumpRopeHandle.ts#AutoMovieArchetypeJumpRopeHandle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareJumpRopeHandlePart.ts#declareJumpRopeHandlePart`. That helper selects defaults from `JUMP_ROPE_HANDLES[handle]`, `JUMP_ROPE_REFERENCE.gripDiameter` and `TRAINING_COLORS.jumpRope.handles`, builds symbolic `half` and `radius` expressions via `MEASURE.times(0.5, ...)`, and emits one `handle` body through `declareStandingBodies` with a `roundRod` `barrel` oriented by `PART_FRAMES.Y_TO_POS_Z`, `{ type: "measured", kg: massKg }`, `dressOf(TRAINING_DRESSES.jumpRopeHandle, "barrel")` drawing, `grip` span site with `holds: { turnX: { type: "open" } }` and `cordMount` point site at the `+Z` tip. All authored sizes, `massKg`, `material` and `color` pass unchanged without local geometry or mass calculation; `@automovie/compiler` and `@automovie/geometry` evaluate the cylinder, bounds and sites.

- satisfied: true