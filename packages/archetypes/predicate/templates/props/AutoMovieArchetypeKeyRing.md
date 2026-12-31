# src/templates/props/AutoMovieArchetypeKeyRing.ts#AutoMovieArchetypeKeyRing.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeKeyRing.part` delegates directly to `declareKeyRingPart` in `src/internal/templates/key-ring/hand-prop-parts/declareKeyRingPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/key-ring/`, composing `@automovie/interface` and public `AutoMovieArchetypePart`.

`declareKeyRingPart` resolves sizes via `ownSizes` (dropping `reference.mass` when `keyCount`, `key`, blade, or bow overrides change) and declares the steel split ring `torusPiece` with `SPLIT_RING` drawing and `ringLoop` site. Keys are declared once in a `groups` entry (`count: { name: "keyCount", value: stated, least: 0 }`, `index: "key"`): each member mounts a `turnedFrame` carrier at symbolic angle `({key} - (stated - 1) / 2) * step` and a hinge joint `key{key}` spanning `[-swingTravel, swingTravel]`. When `params.key` slot is supplied, it mounts the caller's part forwarding `bow`/`blade` sites; otherwise it emits extruded bow (with circular hole) and `keyBladeOutline` blade pieces with matching sites.

The Model Compiler and geometry/physics engines evaluate group expansion, turned frame fan angles, extruded outlines, slot mounting, mass allocation, and joint frames; no local solving, tolerances, hidden repairs, or stores run here. Repeated keys share one group template.

- satisfied: true
