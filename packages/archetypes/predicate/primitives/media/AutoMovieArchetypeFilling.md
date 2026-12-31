# src/primitives/media/AutoMovieArchetypeFilling.ts#AutoMovieArchetypeFilling.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` delegates to `src/internal/primitives/filling/declareFillingPart.ts#declareFillingPart`. It declares one drawn room leaf through public `AutoMovieArchetypePart.leaf` with the authored room shape, look and `drawing` weight, plus a base port projected to the room's lower bound by the shared `bounds` projection. It assembles that leaf with public `AutoMovieArchetypePart`, forwarding the `filling` channel, its shared `-1..1` range and the authored level, density, mass and repose fields into one `fill` output. No level share, volume, mass, depth conversion or slope is evaluated here; those belong to the compiler's fill product and `@automovie/geometry` part assembly. The builder uses only shared interface types and public primitives, computes no domain result and leaves authored faulty values in place for compiler findings.

- satisfied: true
