# src/templates/props/AutoMovieArchetypeRopeLine.ts#AutoMovieArchetypeRopeLine.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRopeLine.part` delegates directly to `declareCordPart` in `src/internal/templates/rope-line/hand-prop-parts/declareCordPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/rope-line/`, composing `@automovie/interface` and public `AutoMovieArchetypePart`.

`declareCordPart` reads `reference[params.model ?? "rope"]`, keeps authored or default `length`, `diameter`, and `linearMass` as symbolic `MEASURE` expressions (computing mass declaratively as `length * linearMass`), and builds one `line` leaf via `pieceLeaf` and `spanning` strut from `[-length/2, radius, 0]` to `[+length/2, radius, 0]`, attaching `{ type: "cord", matter: params.matter }` only when `params.matter` is supplied. It wraps the leaf directly in `AutoMovieArchetypePart.assemble` with `joins: {}` so a loose cord is never pinned at its middle, exposing `base`, `firstEnd`, and `secondEnd` ports and matching hold sites.

The Model Compiler and geometry/physics engines evaluate the strut solid, mass, end port/site frames, and optional cord yield; no local calculation, tolerance, hidden repair, or store occurs.

- satisfied: true
