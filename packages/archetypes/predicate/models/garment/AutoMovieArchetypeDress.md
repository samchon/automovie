# src/models/garment/AutoMovieArchetypeDress.ts#AutoMovieArchetypeDress.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The dress joins the four corresponding waist ports of the shirt and skirt blocks. The skirt may have a separate fabric, pockets, gathers and a zip.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The skirt reads the bodice hem figures and the authored gather ratio. The compiler resolves conditional dart runs and sews the waist.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeDress.test.ts` covers the SDK contract. The dress suite measures asymmetric sewn arcs across both dart states and checks the free rims, hem finish, closures, separate skirt fabric and public finding paths.

A direct caller is `src/models/garment/AutoMovieArchetypeDress.test.ts#joins asymmetric waist arcs across darted and undarted skirt quarters`.

On `018df2b6652` with working changes, the asymmetric join, travelling slider and separate skirt cloth cases passed. The 4° hem case in `AutoMovieArchetypeDress.test.ts` exposed the reversed drop on the back of the attached skirt. After `skirtPoints` took the drop from the wearer's side, the dress suite passed on `211fd058ed8` with working changes, including the darts, slider mass and pocket width. Archetypes still needs the complete garment suite with the revised cut.

- satisfied: false
