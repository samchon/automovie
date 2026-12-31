# src/templates/AutoMovieArchetypeTether.ts#AutoMovieArchetypeTether.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/declareTetherPart.ts#declareTetherPart`, which declares one anchor, swing, optional aim stage, tip, optional twist and optional draw stage per authored load with public `AutoMovieArchetypePart.frame`, `fixed`, `hinge`, `slide` and `ref` operations, and emits authored line overrides and publications. Declared frame effects, joint ranges, travels, names, lines and faults pass unchanged; the helper's projection, cross-product and normalization steps emit symbolic `IAutoMovieModelDeclaration.IExpression` nodes and perform no numeric evaluation, solving or fallback. The compiler and geometry owners evaluate frame transforms, joints, lines, masses and findings. Optional stages are emitted only when authored, and repeated structure is written once per load. `src/templates/tether.test.ts` covers swing, aim, twist, draw, optional line bounds, renamed loads and missing mounts; execution and independent review remain unverified here.

- satisfied: true
