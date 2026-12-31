# src/primitives/media/AutoMovieArchetypeCushion.ts#AutoMovieArchetypeCushion.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` delegates to `src/internal/primitives/cushion/declareCushionPart.ts#declareCushionPart`, which builds one box leaf through public `AutoMovieArchetypePart.leaf`. Top and bottom positions and their contact frames use public `AutoMovieArchetypeMeasure.product` symbolic expressions, so no numeric size is evaluated here. The authored width, height, depth, round, matter, squeeze yield and drawing reach the declaration; `drawing` uses the public finish primitive only as the documented default when omitted. The rest and top contacts come from public `AutoMovieArchetypeContact.of`. Geometry's part assembly evaluates the box, frames, mass and contact sites, and `@automovie/physics` evaluates the squeeze yield law. The helper composes only shared interface types and public primitives, performs no local domain calculation or solver work, and keeps faulty values untouched for the compiler.

- satisfied: true
