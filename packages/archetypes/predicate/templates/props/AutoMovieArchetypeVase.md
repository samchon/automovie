# src/templates/props/AutoMovieArchetypeVase.ts#AutoMovieArchetypeVase.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to the template's private declarations under `src/internal/templates/vase/` and returns the authored `IAutoMoviePartAssembly` unchanged; the public file imports only shared interface types and those own helpers. Traced from source, the own helper closure imports only `@automovie/interface`, public primitives, public templates and files inside its own `vase` directory, constructs symbolic geometry and contact declarations with the public primitives (`AutoMovieArchetypePart`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeSketch`, `AutoMovieArchetypeMatter`, `AutoMovieArchetypeContact` and the shape/media primitives), and leaves binding, geometry, placement, mass, joint motion and findings to the compiler without local domain solving, tolerances, repairs or stores. Inactive choices, optional slots and unrequested detail remain declarative arrays resolved by the compiler. Written suite `src/templates/props/AutoMovieArchetypeVase.test.ts#holds a vase of 30 cm round its middle` and its sibling cases cover this template's valid, symbolic and faulty inputs; they have not been executed here, and independent review and CI proof remain outstanding.

- satisfied: true
