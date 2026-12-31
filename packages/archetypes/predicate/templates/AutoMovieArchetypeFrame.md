# src/templates/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/declareFramePart.ts#declareFramePart`, which delegates to the shared private mounting helper `src/internal/templates/mountParts.ts#mountParts`. The helper names each supplied member once, creates its use, fixed join, publication refs and conflict variants from the authored inputs, and emits one `AutoMovieArchetypePart.assemble` declaration. Authored parts, demands, placements, publications and invalid values pass unchanged; no geometry, placement, fit, clearance, mass or motion is calculated here. The compiler and geometry owners evaluate placement, joints, slots, masses and findings. The helper processes only the declared members and omits empty optional fields. `src/templates/frame.test.ts` and `src/templates/mountParts.test.ts` cover ordinary, copy, missing-mount and publication cases; execution and independent review remain unverified here.

- satisfied: true
