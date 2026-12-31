# src/primitives/media/AutoMovieArchetypeFormMorph.ts#AutoMovieArchetypeFormMorph.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` delegates to `src/internal/primitives/form-morph/declareFormMorphPart.ts#declareFormMorphPart`, which copies the authored base leaf fields through public `AutoMovieArchetypePart.leaf` and attaches one `form` object containing the authored control name, rows and optional physical-follow law. It performs no interpolation, shape difference, port or site motion, mass change or channel registration. Row validation, control channel creation, solid and port following and mass evaluation are performed by the compiler's part binding and `@automovie/geometry`'s part form assembly, with the form product and any effects owned there. The builder uses only shared interface declarations and the public part primitive and keeps faulty or unmatched rows unchanged for compiler findings.

- satisfied: true
