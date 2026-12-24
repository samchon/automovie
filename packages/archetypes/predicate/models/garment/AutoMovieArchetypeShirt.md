# src/models/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The declaration has fronts with facings that lap by the button stand, backs, sleeves of two halves with cuffs, and by choice a stand collar with a leaf, a chest pocket and rolled sleeve ends. It names the part of the body each piece goes around, and leaves the wrapping, the fastening and the drape to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Widths, neck depths and slopes are written as formulas over the wearer's measures, the shoulder's rise being a tangent the compiler evaluates. Sleeve caps and collar lengths are unknowns bound to the armhole and the neckline by equal seams. The only sums made while declaring place stated lengths next to each other. The author states how finely the cloth and the collar are divided.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/garment/AutoMovieArchetypeShirt.test.ts` measures the finished chest of two sizes, cuts three shoulder slopes, repeats a cut exactly, and names every measure that is no number by its public field. It traces the fold of the leaf along its stand and of a rolled sleeve all the way round, divides the collar more finely on request, sews the pocket by three sides, lists the hand sites and refuses five impossible shirts. Joint limits do not apply to flat cloth.

The measured chest and the collar's division are written and not run.

- satisfied: false
