# src/templates/gym/AutoMovieArchetypeJumpRope.ts#AutoMovieArchetypeJumpRope.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareJumpRopePart.ts#declareJumpRopePart`. That helper resolves omitted `stock` and `handleLength` from `JUMP_ROPE_CABLES` and `JUMP_ROPE_HANDLES` (leaving `"specimen"` undefined so the compiler reports missing sizes), builds `AutoMovieArchetypeDraw.draw` with `authoredLimit` rules and (when `swing` is supplied) symbolic `laws` for `halfSpan`, `reach` and `length` plus the cable-length `constraints` inequality (`length - stock <= 0`), and mounts `build` via `AutoMovieArchetypePart.use` inside `AutoMovieArchetypePart.assemble` with `forwarded`. `build` uses `declareStandingBodies` with `JUMP_ROPE_REFERENCE`, `TRAINING_COLORS.jumpRope`, `TRAINING_DRESSES.jumpRope` and `declareMirrorSymmetry` to emit either the straight floor `rope` (`strutBetween` cord and two `roundRod` handles with `leftGrip`/`rightGrip`) or the swinging `handles`/`loop` assembly joined by the endless `ropeTurn` hinge with a `torus` arc and optional `cordLegLeft`/`cordLegRight` rods. `@automovie/compiler` and `@automovie/geometry` evaluate the draw laws, constraints, limits, hinge and mass allocation.

- satisfied: true
