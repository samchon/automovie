# src/templates/props/AutoMovieArchetypeTorch.ts#AutoMovieArchetypeTorch.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeTorch.part` delegates once to `src/internal/templates/props-equipment/hand-prop-parts/declareTorchPart.ts` with `params` and `REFERENCE`. `declareTorchPart` merges `params.colors` over `practical-lighting/LIGHT_COLORS.torch`, resolves `ownSizes` over `reference` plus `SWITCH` and `practical-lighting/TORCH_MODELS[params.model ?? "twoCellD"]`, and computes barrel, head and button positions strictly with symbolic `MEASURE` expressions. It declares `barrel` (`rodPiece`), `head` (`rodPiece` with `practical-lighting/TORCH_HEAD`), and `button` (`rodPiece` carried by `switch`), dressed via `dressPieces` with `HAND_LIGHT_DRESSES.torch`, plus the `switch` slide move and `grip` (`bodyGrip`), `lens` and `switchPush` sites through `declareObjectPart`. All helpers belong to `src/internal/templates/props-equipment/`, `@automovie/interface`, public primitives and public templates without cycles or cross-builder private imports. No local solver, tolerance, random draw or store runs; faulty inputs pass unchanged to the compiler and engine owners, which evaluate geometry, head detail, mass, slide motion and clearance.

- satisfied: true
