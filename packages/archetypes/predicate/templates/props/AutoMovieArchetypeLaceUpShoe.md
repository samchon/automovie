# src/templates/props/AutoMovieArchetypeLaceUpShoe.ts#AutoMovieArchetypeLaceUpShoe.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeLaceUpShoe.part` delegates directly to `declareLaceUpShoePart` in `src/internal/templates/lace-up-shoe/wearable-geometry/declareLaceUpShoePart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/lace-up-shoe/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareLaceUpShoePart` resolves sizes via `ownSizes` (dropping `reference.mass` when any place override changes) and merges `LACE_UP_SHOE_COLORS`. Using symbolic `MEASURE` and `difference` expressions, it declares extruded `sole` and hinged `toe-sole`, lofted `ball-upper`, hinged `toe-upper` (reading `{ dimension: half }` stations from `LACE_UP_SHOE_TOE`), `toe-cap`, walled `heel-counter`, `left-quarter`, `right-quarter`, and `tongue` box, dressed via `dressPieces`/`FITTING_DETAILS.laceUpShoe`. Eyelets and tabs are declared once inside a `groups` entry (`index: "row"`, `first: 1`, `count: { name: "rows", value: rows, least: 1 }`) using `{row.previous}` spacing, with `atFirst` attaching lace rails, `sidesAlike` symmetry, and `leftLaceMouth`/`rightLaceMouth` sites. Hinge `toes` spans `[0, toeBend]` at the ball line, alongside `wear` and `mouth` sites. `withDraw` binds `width` with `LACE_UP_SHOE_UNITS` and `TOE_CHORDS` draw laws.

The Model Compiler and geometry/physics engines evaluate `TOE_CHORDS` laws, loft/extrusion meshes, group row expansion, symmetry, hinge motion, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores occur. Repeated eyelet rows share one group definition.

- satisfied: true
