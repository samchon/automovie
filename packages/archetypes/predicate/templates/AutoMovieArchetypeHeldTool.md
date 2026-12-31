# src/templates/AutoMovieArchetypeHeldTool.ts#AutoMovieArchetypeHeldTool.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/declareHeldTool.ts#declareHeldTool`, which forwards the authored handle, fittings, grip sites and added end sites to `src/internal/templates/mountParts.ts#mountParts`. Parts, demands, joints, followers, locks, publications and faults pass unchanged; no grip alignment, edge placement, mass or clearance is calculated locally. The compiler and geometry owners evaluate the mounted tool, contacts, mass and findings. Only declared fittings, grips and ends are emitted, and optional publications remain absent otherwise. `src/templates/heldTool.test.ts` and `src/templates/mountParts.test.ts` cover optional slots, followed and locked fittings, supplied heads and publications; execution and independent review remain unverified here.

- satisfied: true
